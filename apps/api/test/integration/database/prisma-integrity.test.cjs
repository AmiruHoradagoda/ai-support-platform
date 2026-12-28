const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const { Client } = require('pg');
require('dotenv/config');

test('isolated PostgreSQL schema enforces auth integrity (all test rows rolled back)', async () => {
  assert.equal(
    new URL(process.env.DATABASE_URL).pathname,
    '/ai_support_better_auth',
  );
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
  });
  await client.connect();
  try {
    assert.equal(
      (await client.query('SELECT current_database() AS name')).rows[0].name,
      'ai_support_better_auth',
    );
    await client.query('BEGIN');
    const userId = randomUUID();
    const email = `${userId}@example.invalid`;
    const user = await client.query(
      'INSERT INTO users (id,name,email,"updatedAt") VALUES ($1,$2,$3,now()) RETURNING role,active',
      [userId, 'Integrity test', email],
    );
    assert.deepEqual(user.rows[0], { role: 'CUSTOMER', active: true });
    const invalid = async (sql, values, code) => {
      await client.query('SAVEPOINT integrity_check');
      await assert.rejects(
        client.query(sql, values),
        (error) => error.code === code,
      );
      await client.query('ROLLBACK TO SAVEPOINT integrity_check');
    };
    await invalid(
      'UPDATE users SET role=$1 WHERE id=$2',
      ['OWNER', userId],
      '23514',
    );
    await invalid(
      'INSERT INTO users (name,email,"updatedAt") VALUES ($1,$2,now())',
      ['Duplicate', email],
      '23505',
    );
    const token = randomUUID();
    await client.query(
      'INSERT INTO session (token,"expiresAt","updatedAt","userId") VALUES ($1,now()+interval \'24 hours\',now(),$2)',
      [token, userId],
    );
    await invalid(
      'INSERT INTO session (token,"expiresAt","updatedAt","userId") VALUES ($1,now(),now(),$2)',
      [token, userId],
      '23505',
    );
    await invalid(
      'INSERT INTO session (token,"expiresAt","updatedAt","userId") VALUES ($1,now(),now(),$2)',
      [randomUUID(), randomUUID()],
      '23503',
    );
    await invalid(
      'INSERT INTO account ("accountId","providerId","updatedAt","userId") VALUES ($1,$2,now(),$3)',
      [randomUUID(), 'credential', randomUUID()],
      '23503',
    );
    await client.query(
      'INSERT INTO account ("accountId","providerId","updatedAt","userId") VALUES ($1::text,$2,now(),$1::uuid)',
      [userId, 'credential'],
    );
    await invalid(
      'INSERT INTO account ("accountId","providerId","updatedAt","userId") VALUES ($1::text,$2,now(),$1::uuid)',
      [userId, 'credential'],
      '23505',
    );
    const types = await client.query(
      "SELECT table_name,column_name,data_type FROM information_schema.columns WHERE table_schema='public' AND table_name IN ('users','account','session','verification') AND column_name IN ('id','userId')",
    );
    assert.equal(types.rows.length, 6);
    for (const field of types.rows) assert.equal(field.data_type, 'uuid');
    const columns = await client.query(
      "SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='users'",
    );
    assert.ok(
      !columns.rows.some((field) => field.column_name === 'passwordHash'),
    );
    await client.query('DELETE FROM users WHERE id=$1', [userId]);
    for (const table of ['session', 'account']) {
      assert.equal(
        (
          await client.query(
            `SELECT count(*)::int AS count FROM ${table} WHERE "userId"=$1`,
            [userId],
          )
        ).rows[0].count,
        0,
      );
    }
  } finally {
    await client.query('ROLLBACK');
    await client.end();
  }
});

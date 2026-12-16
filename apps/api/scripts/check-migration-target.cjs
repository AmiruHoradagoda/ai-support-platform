const assert = require('node:assert/strict');
const { Client } = require('pg');
require('dotenv/config');

async function main() {
  const database = new URL(process.env.DATABASE_URL);
  const shadow = new URL(process.env.SHADOW_DATABASE_URL);
  assert.equal(database.pathname, '/ai_support_better_auth');
  assert.equal(shadow.pathname, '/ai_support_ba_shadow');
  assert.equal(database.host, shadow.host);
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(database.hostname));
  for (const url of [database, shadow]) {
    assert.ok(['postgres:', 'postgresql:'].includes(url.protocol));
    assert.equal(url.searchParams.get('schema') ?? 'public', 'public');
  }

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
  });
  try {
    await client.connect();
    const { rows } = await client.query('SELECT current_database() AS name');
    assert.equal(rows[0].name, 'ai_support_better_auth');
    console.log(
      'Verified isolated local migration target: ai_support_better_auth',
    );
  } finally {
    await client.end();
  }
}

main().catch(() => {
  // Do not print connection errors, which may contain credentials.
  console.error(
    'Migration target check failed. Expected local ai_support_better_auth and ai_support_ba_shadow.',
  );
  process.exitCode = 1;
});

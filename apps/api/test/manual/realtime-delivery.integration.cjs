const test = require('node:test');
const assert = require('node:assert/strict');
const { io } = require('socket.io-client');

const baseURL = 'http://localhost:3001';
const ticketId = process.env.SUPPORT_TEST_TICKET_ID;
const cookie = process.env.SUPPORT_TEST_COOKIE;

test(
  'Deliver a saved message to the ticket room',
  { timeout: 15000 },
  async (t) => {
    assert.ok(ticketId, 'Test ticket ID required');
    assert.ok(cookie, 'Test session cookie required');

    const socket = io(`${baseURL}/support`, {
      transports: ['websocket'],
      extraHeaders: {
        Origin: 'http://localhost:3000',
        Cookie: cookie,
      },
      autoConnect: false,
      reconnection: false,
      timeout: 3000,
    });

    t.after(() => socket.disconnect());

    await new Promise((resolve, reject) => {
      socket.once('connect', resolve);
      socket.once('connect_error', reject);
      socket.connect();
    });

    const joined = await socket
      .timeout(3000)
      .emitWithAck('ticket.join', { ticketId });

    assert.equal(joined.status, 'joined');

    const body = `Integration test ${Date.now()}`;

    const eventPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(
          new Error(
            'Saved message was not delivered as message.created within 5 seconds',
          ),
        );
      }, 5000);
      t.after(() => clearTimeout(timer));
      socket.once('message.created', (message) => {
        clearTimeout(timer);
        resolve(message);
      });
    });

    const responsePromise = fetch(`${baseURL}/tickets/${ticketId}/messages`, {
      method: 'POST',
      headers: {
        Cookie: cookie,
        Origin: 'http://localhost:3000',
        'X-CSRF-Protection': '1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ body }),
      signal: AbortSignal.timeout(5000),
    }).then(async (response) => {
      assert.equal(
        response.status,
        201,
        'Message creation must return HTTP 201',
      );
      return response.json();
    });

    const [savedMessage, receivedMessage] = await Promise.all([
      responsePromise,
      eventPromise,
    ]);

    assert.equal(receivedMessage.id, savedMessage.id);
    assert.equal(receivedMessage.body, body);
    assert.equal(receivedMessage.ticketId, ticketId);
  },
);

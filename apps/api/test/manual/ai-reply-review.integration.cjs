const test = require('node:test');
const assert = require('node:assert/strict');
const { io } = require('socket.io-client');
const { randomUUID } = require('node:crypto');

const baseURL = 'http://localhost:3001';
const ticketId = process.env.SUPPORT_TEST_TICKET_ID;
const agentCookie = process.env.SUPPORT_TEST_COOKIE;
const customerCookie = process.env.SUPPORT_TEST_CUSTOMER_COOKIE;

async function request(method, path, cookie, body) {
  const response = await fetch(`${baseURL}${path}`, {
    method,
    headers: {
      Cookie: cookie,
      Origin: 'http://localhost:3000',
      'X-CSRF-Protection': '1',
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });

  return {
    status: response.status,
    body: await response.json(),
  };
}

test(
  'Reply approval, idempotent sending and realtime delivery',
  { timeout: 30000 },
  async (t) => {
    assert.ok(ticketId);
    assert.ok(agentCookie);
    assert.ok(customerCookie);

    const suggestions = await request(
      'GET',
      `/tickets/${ticketId}/ai-suggestions?type=REPLY_DRAFT`,
      agentCookie,
    );

    assert.equal(suggestions.status, 200);

    const pending = suggestions.body.data.filter(
      (item) => item.reviewStatus === 'PENDING',
    );

    assert.ok(pending.length >= 2, 'Two pending reply drafts required');

    const approvedPath = `/ai-suggestions/${pending[0].id}`;
    const rejectedPath = `/ai-suggestions/${pending[1].id}`;

    // Pending replies cannot be sent
    const blocked = await request('POST', `${approvedPath}/send`, agentCookie);

    assert.equal(blocked.status, 409);

    // Edit and approve
    const draft = `Approved test reply ${randomUUID()}`;

    const approved = await request(
      'POST',
      `${approvedPath}/edit-reply-draft`,
      agentCookie,
      { draft },
    );

    assert.equal(approved.status, 200);
    assert.equal(approved.body.reviewStatus, 'EDITED');
    assert.equal(approved.body.reviewedResult.draft, draft);

    // Approval does not send a message
    const beforeSend = await request(
      'GET',
      `/tickets/${ticketId}/messages`,
      customerCookie,
    );

    assert.equal(beforeSend.status, 200);
    assert.ok(!beforeSend.body.data.some((m) => m.body === draft));

    // Reject the second suggestion
    const rejected = await request(
      'POST',
      `${rejectedPath}/reject`,
      agentCookie,
    );

    assert.equal(rejected.status, 200);
    assert.equal(rejected.body.reviewStatus, 'REJECTED');

    const rejectedSend = await request(
      'POST',
      `${rejectedPath}/send`,
      agentCookie,
    );

    assert.equal(rejectedSend.status, 409);

    // Connect customer to WebSocket
    const socket = io(`${baseURL}/support`, {
      transports: ['websocket'],
      extraHeaders: {
        Cookie: customerCookie,
        Origin: 'http://localhost:3000',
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

    // Listen for the saved reply
    const received = [];

    const eventPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('Message event not received')),
        5000,
      );

      t.after(() => clearTimeout(timer));

      socket.on('message.created', (message) => {
        if (message.body !== draft) return;

        received.push(message);

        clearTimeout(timer);
        resolve(message);
      });
    });

    // Send the same approved reply concurrently
    const [responses, event] = await Promise.all([
      Promise.all([
        request('POST', `${approvedPath}/send`, agentCookie),
        request('POST', `${approvedPath}/send`, agentCookie),
      ]),
      eventPromise,
    ]);

    assert.equal(responses[0].status, 200);
    assert.equal(responses[1].status, 200);

    // Both requests must return the same message
    assert.equal(responses[0].body.id, responses[1].body.id);

    assert.equal(event.id, responses[0].body.id);
    assert.equal(event.body, draft);
    assert.equal(event.ticketId, ticketId);

    // Verify saved message history
    const messages = await request(
      'GET',
      `/tickets/${ticketId}/messages`,
      customerCookie,
    );

    assert.equal(messages.status, 200);

    const matches = messages.body.data.filter(
      (message) => message.body === draft,
    );

    assert.equal(matches.length, 1);

    // Check for duplicate events within a short local window
    await new Promise((resolve) => setTimeout(resolve, 300));

    assert.equal(received.length, 1);
  },
);

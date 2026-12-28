const test = require('node:test');
const assert = require('node:assert/strict');

const baseURL = 'http://localhost:3001';

const ticketId = process.env.SUPPORT_TEST_TICKET_ID;
const agentCookie = process.env.SUPPORT_TEST_COOKIE;
const customerCookie = process.env.SUPPORT_TEST_CUSTOMER_COOKIE;

async function request(method, path, cookie, body) {
  const response = await fetch(`${baseURL}${path}`, {
    method,
    headers: {
      Origin: 'http://localhost:3000',
      'X-CSRF-Protection': '1',
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });

  return {
    status: response.status,
    body: await response.json(),
  };
}

test('Secure and concurrent AI triage review', async () => {
  assert.ok(ticketId, 'Test ticket required');
  assert.ok(agentCookie, 'Agent cookie required');
  assert.ok(customerCookie, 'Customer cookie required');

  const suggestionsPath = `/tickets/${ticketId}/ai-suggestions?type=TRIAGE`;

  const before = await request('GET', suggestionsPath, agentCookie);

  assert.equal(before.status, 200);

  const suggestion = before.body.data.find(
    (item) => item.reviewStatus === 'PENDING',
  );

  assert.ok(suggestion, 'Pending triage suggestion required');

  const path = `/ai-suggestions/${suggestion.id}`;
  const original = suggestion.structuredResult;

  // Authentication
  const unauthorized = await request('POST', `${path}/accept`);

  assert.equal(unauthorized.status, 401);

  // Authorization
  const forbidden = await request('POST', `${path}/accept`, customerCookie);

  assert.equal(forbidden.status, 403);

  // Input validation
  const invalid = await request('POST', `${path}/edit-triage`, agentCookie, {
    ...original,
    priority: 'INVALID',
  });

  assert.equal(invalid.status, 400);

  // Concurrent reviews
  const responses = await Promise.all([
    request('POST', `${path}/accept`, agentCookie),

    request('POST', `${path}/edit-triage`, agentCookie, {
      ...original,
      priority: original.priority === 'URGENT' ? 'HIGH' : 'URGENT',
    }),
  ]);

  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);

  const successful = responses.find((r) => r.status === 200).body;

  // Verify ticket classification
  const ticket = await request('GET', `/tickets/${ticketId}`, agentCookie);

  assert.equal(ticket.status, 200);
  assert.equal(ticket.body.category, successful.reviewedResult.category);
  assert.equal(ticket.body.priority, successful.reviewedResult.priority);

  // Verify original AI result is preserved
  const after = await request('GET', suggestionsPath, agentCookie);

  assert.equal(after.status, 200);

  const reviewed = after.body.data.find((item) => item.id === suggestion.id);

  assert.deepEqual(reviewed.structuredResult, original);
  assert.equal(reviewed.reviewStatus, successful.reviewStatus);

  // Verify audit trail
  const activities = await request(
    'GET',
    `/tickets/${ticketId}/activity`,
    agentCookie,
  );

  assert.equal(activities.status, 200);

  const reviewLogs = activities.body.data.filter(
    (item) =>
      item.action === 'AI_SUGGESTION_REVIEWED' &&
      item.metadata.suggestionId === suggestion.id,
  );

  assert.equal(reviewLogs.length, 1);
});

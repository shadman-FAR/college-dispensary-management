process.env.JWT_SECRET = 'test-secret-for-automated-tests';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const jwt = require('jsonwebtoken');
const app = require('../src/app');

let server;
let base;

before(async () => {
  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  base = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  if (server.closeAllConnections) server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

const adminRoutes = [
  ['GET', '/api/admin/stats'],
  ['GET', '/api/admin/users'],
  ['POST', '/api/admin/users'],
  ['PATCH', '/api/admin/users/123'],
  ['GET', '/api/admin/coordinators'],
  ['POST', '/api/admin/coordinators'],
  ['GET', '/api/admin/settings'],
  ['PUT', '/api/admin/settings/clinicName'],
];

test('every admin route rejects requests with no token (401)', async () => {
  for (const [method, path] of adminRoutes) {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : '{}' });
    assert.strictEqual(res.status, 401, method + ' ' + path);
  }
});

test('a forged admin token signed with the wrong secret is rejected (401)', async () => {
  const forged = jwt.sign({ id: '64b000000000000000000000', role: 'admin' }, 'some-other-secret');
  const res = await fetch(base + '/api/admin/stats', { headers: { Authorization: 'Bearer ' + forged } });
  assert.strictEqual(res.status, 401);
});

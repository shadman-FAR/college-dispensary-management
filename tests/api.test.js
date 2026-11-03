process.env.JWT_SECRET = 'test-secret-for-automated-tests';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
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

async function call(method, path, body, headers = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch (e) { /* no body */ }
  return { status: res.status, data, headers: res.headers };
}

test('health endpoint responds', async () => {
  const r = await call('GET', '/api/health');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.data.status, 'ok');
});

test('config exposes a valid student ID pattern', async () => {
  const r = await call('GET', '/api/config');
  assert.strictEqual(r.status, 200);
  assert.doesNotThrow(() => new RegExp(r.data.studentIdPattern));
  assert.ok(new RegExp(r.data.studentIdPattern).test('2023bit018'));
});

test('security headers are present', async () => {
  const r = await call('GET', '/api/health');
  assert.ok(r.headers.get('content-security-policy'));
  assert.strictEqual(r.headers.get('x-powered-by'), null);
});

test('unknown API route returns 404 JSON', async () => {
  const r = await call('GET', '/api/nothing');
  assert.strictEqual(r.status, 404);
});

test('/me without a token returns 401', async () => {
  const r = await call('GET', '/api/auth/me');
  assert.strictEqual(r.status, 401);
});

test('garbage bearer token returns 401', async () => {
  const r = await call('GET', '/api/auth/me', null, { Authorization: 'Bearer not-a-real-token' });
  assert.strictEqual(r.status, 401);
});

test('login rejects an object identifier (NoSQL injection attempt)', async () => {
  const r = await call('POST', '/api/auth/login', { identifier: { $ne: '' }, password: { $ne: '' } });
  assert.strictEqual(r.status, 400);
});

test('signup rejects a bad student ID before touching the database', async () => {
  const r = await call('POST', '/api/auth/signup', { name: 'Test User', studentId: 'abc123', password: 'Strong123' });
  assert.strictEqual(r.status, 400);
  assert.ok(Array.isArray(r.data.errors) && r.data.errors.length > 0);
});

test('admin-check without a token returns 401', async () => {
  const r = await call('GET', '/api/auth/admin-check');
  assert.strictEqual(r.status, 401);
});

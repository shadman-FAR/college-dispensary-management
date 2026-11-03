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

const routes = [
  ['GET', '/api/doctor/slots'],
  ['POST', '/api/doctor/slots'],
  ['DELETE', '/api/doctor/slots/64b000000000000000000000'],
  ['GET', '/api/doctor/appointments'],
  ['PATCH', '/api/doctor/appointments/64b000000000000000000000/decision'],
  ['GET', '/api/student/doctors'],
  ['GET', '/api/student/slots'],
  ['POST', '/api/student/appointments'],
  ['GET', '/api/student/appointments'],
  ['PATCH', '/api/student/appointments/64b000000000000000000000/cancel'],
  ['GET', '/api/student/history'],
];

test('every doctor and student route rejects requests with no token (401)', async () => {
  for (const [method, path] of routes) {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'GET' || method === 'DELETE' ? undefined : '{}',
    });
    assert.strictEqual(res.status, 401, method + ' ' + path);
  }
});

test('forged tokens signed with the wrong secret are rejected (401)', async () => {
  for (const [role, path] of [['doctor', '/api/doctor/slots'], ['student', '/api/student/history']]) {
    const forged = jwt.sign({ id: '64b000000000000000000000', role }, 'some-other-secret');
    const res = await fetch(base + path, { headers: { Authorization: 'Bearer ' + forged } });
    assert.strictEqual(res.status, 401, path);
  }
});

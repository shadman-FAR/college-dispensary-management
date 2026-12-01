process.env.JWT_SECRET = 'test-secret-for-automated-tests';
process.env.STUDENT_ID_REGEX = '^20\\d{2}[a-z]{2,5}\\d{3}$';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const TEST_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/college_dispensary_test';
if (!/_test(\?|$)/.test(TEST_URI)) throw new Error('Refusing to run: the test database name must end with _test');

const app = require('../src/app');
const User = require('../src/models/User');
const Coordinator = require('../src/models/Coordinator');
const MedicalRecord = require('../src/models/MedicalRecord');
const Notice = require('../src/models/Notice');
const dt = require('../src/utils/dateTime');

const PASS = 'Strong123';
const ctx = {};
let server;
let base;

async function call(method, path, body, token) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch (e) { /* no body */ }
  return { status: res.status, data };
}

async function login(id) {
  const r = await call('POST', '/api/auth/login', { identifier: id, password: PASS });
  assert.strictEqual(r.status, 200, 'login failed for ' + id);
  return r.data.token;
}

before(async () => {
  await mongoose.connect(TEST_URI, { serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));

  const passwordHash = await bcrypt.hash(PASS, 4);
  const [cBit, cBcs] = await Coordinator.create([
    { name: 'Prof. Bit', email: 'bit.coord@test.local', branchCode: 'bit', department: 'IT' },
    { name: 'Prof. Bcs', email: 'bcs.coord@test.local', branchCode: 'bcs', department: 'CS' },
  ]);
  const users = await User.create([
    { role: 'admin', name: 'Admin', email: 'admin@test.local', passwordHash },
    { role: 'doctor', name: 'Dr Test', email: 'doc@test.local', passwordHash },
    { role: 'student', name: 'Student A', studentId: '2023bit001', admissionYear: 2023, branchCode: 'bit', passwordHash },
    { role: 'student', name: 'Student B', studentId: '2023bit002', admissionYear: 2023, branchCode: 'bit', passwordHash },
    { role: 'coordinator', name: 'Prof. Bit', email: 'bit.coord@test.local', branchCode: 'bit', coordinatorRef: cBit._id, passwordHash },
    { role: 'coordinator', name: 'Prof. Bcs', email: 'bcs.coord@test.local', branchCode: 'bcs', coordinatorRef: cBcs._id, passwordHash },
  ]);
  ctx.cBit = cBit;
  ctx.studentB = users[3];
  ctx.doctor = users[1];

  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  base = 'http://127.0.0.1:' + server.address().port;

  ctx.admin = await login('admin@test.local');
  ctx.doc = await login('doc@test.local');
  ctx.a = await login('2023bit001');
  ctx.b = await login('2023bit002');
  ctx.cb = await login('bit.coord@test.local');
  ctx.cs = await login('bcs.coord@test.local');
});

after(async () => {
  if (server) {
    if (server.closeAllConnections) server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('signup cannot create an admin and rejects duplicates', async () => {
  const body = { name: 'New Student', studentId: '2023bit050', password: PASS, role: 'admin' };
  const r = await call('POST', '/api/auth/signup', body);
  assert.strictEqual(r.status, 201);
  assert.strictEqual(r.data.user.role, 'student');
  const again = await call('POST', '/api/auth/signup', body);
  assert.strictEqual(again.status, 409);
});

test('booking is atomic: a second student cannot take the same slot', async () => {
  const date = dt.addDays(1);
  const made = await call('POST', '/api/doctor/slots', { date, startTime: '09:00', endTime: '10:00' }, ctx.doc);
  assert.strictEqual(made.status, 201);
  const list = await call('GET', '/api/student/slots', null, ctx.a);
  assert.ok(list.data.slots.length >= 4);
  const slotId = list.data.slots[0].id;
  const first = await call('POST', '/api/student/appointments', { slotId, reason: 'Fever' }, ctx.a);
  assert.strictEqual(first.status, 201);
  const second = await call('POST', '/api/student/appointments', { slotId, reason: 'Cough' }, ctx.b);
  assert.strictEqual(second.status, 409);
  ctx.apptId = first.data.appointment.id;
});

test('doctor approval is visible to the student', async () => {
  const d = await call('GET', '/api/student/appointments', null, ctx.a);
  assert.strictEqual(d.status, 200);
  const gone = await call('PATCH', '/api/doctor/appointments/' + ctx.apptId + '/decision', { decision: 'approve' }, ctx.doc);
  assert.strictEqual(gone.status, 404);
  const mine = await call('GET', '/api/student/appointments', null, ctx.a);
  assert.strictEqual(mine.data.appointments[0].status, 'approved');
});

test('a student cannot read another student\'s medical history', async () => {
  await MedicalRecord.create({ student: ctx.studentB._id, doctor: ctx.doctor._id, diagnosis: 'B private diagnosis' });
  const a = await call('GET', '/api/student/history?student=' + ctx.studentB._id, null, ctx.a);
  assert.strictEqual(a.status, 200);
  assert.strictEqual(a.data.records.length, 0);
  const b = await call('GET', '/api/student/history', null, ctx.b);
  assert.strictEqual(b.data.records.length, 1);
});

test('consultation creates a history entry and cannot be repeated', async () => {
  const url = '/api/doctor/appointments/' + ctx.apptId + '/consultation';
  const r = await call('POST', url, { diagnosis: 'Seasonal flu', notes: 'Private note', prescription: 'Rest' }, ctx.doc);
  assert.strictEqual(r.status, 201);
  const again = await call('POST', url, { diagnosis: 'Again' }, ctx.doc);
  assert.strictEqual(again.status, 409);
  const h = await call('GET', '/api/student/history', null, ctx.a);
  assert.strictEqual(h.data.records.length, 1);
  assert.strictEqual(h.data.records[0].diagnosis, 'Seasonal flu');
});

test('bed-rest notice goes to the right coordinator with no health details', async () => {
  const body = { appointmentId: ctx.apptId, reasonCategory: 'illness', restDays: 3, startDate: dt.localDate() };
  const r = await call('POST', '/api/doctor/notices', body, ctx.doc);
  assert.strictEqual(r.status, 201);
  const dup = await call('POST', '/api/doctor/notices', body, ctx.doc);
  assert.strictEqual(dup.status, 409);
  const stored = await Notice.findOne({}).lean();
  assert.ok(!('diagnosis' in stored) && !('notes' in stored), 'notice must not hold health details');
  assert.strictEqual(String(stored.coordinator), String(ctx.cBit._id));
  const unknown = await call('POST', '/api/doctor/notices', { ...body, appointmentId: '64b000000000000000000000' }, ctx.doc);
  assert.strictEqual(unknown.status, 409);
});

test('coordinators see only their own branch notices, without health details', async () => {
  const mine = await call('GET', '/api/coordinator/notices', null, ctx.cb);
  assert.strictEqual(mine.data.notices.length, 1);
  const text = JSON.stringify(mine.data).toLowerCase();
  for (const word of ['diagnosis', 'notes', 'prescription', 'seasonal flu', 'private note']) {
    assert.ok(!text.includes(word), 'coordinator response leaked: ' + word);
  }
  const other = await call('GET', '/api/coordinator/notices', null, ctx.cs);
  assert.strictEqual(other.data.notices.length, 0);
  const own = await call('GET', '/api/student/notices', null, ctx.a);
  assert.strictEqual(own.data.notices.length, 1);
  const wall = await call('GET', '/api/doctor/slots', null, ctx.cb);
  assert.strictEqual(wall.status, 403);
});

test('notice input is validated', async () => {
  const b = { appointmentId: ctx.apptId, startDate: dt.localDate() };
  const tooLong = await call('POST', '/api/doctor/notices', { ...b, reasonCategory: 'illness', restDays: 99 }, ctx.doc);
  assert.strictEqual(tooLong.status, 400);
  const badCat = await call('POST', '/api/doctor/notices', { ...b, reasonCategory: 'cancer', restDays: 2 }, ctx.doc);
  assert.strictEqual(badCat.status, 400);
});

test('administrators cannot use doctor, student or coordinator routes', async () => {
  for (const path of ['/api/doctor/slots', '/api/student/history', '/api/coordinator/notices']) {
    const r = await call('GET', path, null, ctx.admin);
    assert.strictEqual(r.status, 403, path);
  }
});



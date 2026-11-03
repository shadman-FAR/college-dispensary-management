process.env.STUDENT_ID_REGEX = '^20\\d{2}[a-z]{2,5}\\d{3}$';
const test = require('node:test');
const assert = require('node:assert');
const { validateStudentId } = require('../src/utils/studentId');

test('accepts a valid ID and parses its parts', () => {
  const r = validateStudentId('2023bit018');
  assert.strictEqual(r.valid, true);
  assert.strictEqual(r.admissionYear, 2023);
  assert.strictEqual(r.branchCode, 'bit');
  assert.strictEqual(r.roll, '018');
});

test('accepts uppercase and surrounding spaces', () => {
  assert.strictEqual(validateStudentId('  2023BIT018 ').valid, true);
});

test('rejects bad formats', () => {
  for (const bad of ['2023bit18', 'bit2023018', '2023bit0188', '2023018', 'abc', '']) {
    assert.strictEqual(validateStudentId(bad).valid, false, 'should reject: ' + bad);
  }
});

test('rejects non-string input', () => {
  for (const bad of [undefined, null, 123, {}, ['2023bit018']]) {
    assert.strictEqual(validateStudentId(bad).valid, false);
  }
});

test('rejects years before 2000 and in the future', () => {
  assert.strictEqual(validateStudentId('1999bit018').valid, false);
  assert.strictEqual(validateStudentId('2099bit018').valid, false);
});

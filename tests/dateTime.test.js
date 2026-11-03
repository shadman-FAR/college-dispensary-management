const test = require('node:test');
const assert = require('node:assert');
const dt = require('../src/utils/dateTime');

test('isValidDate accepts real dates and rejects impossible ones', () => {
  assert.strictEqual(dt.isValidDate('2026-11-05'), true);
  assert.strictEqual(dt.isValidDate('2028-02-29'), true);
  for (const bad of ['2026-02-30', '2026-13-01', 'abc', '2026-1-5', '', undefined, 20261105]) {
    assert.strictEqual(dt.isValidDate(bad), false, 'should reject: ' + bad);
  }
});

test('isValidTime accepts HH:MM only', () => {
  for (const ok of ['00:00', '09:30', '23:59']) assert.strictEqual(dt.isValidTime(ok), true);
  for (const bad of ['24:00', '9:30', '10:60', '10:5', 'ab:cd', null, 930]) {
    assert.strictEqual(dt.isValidTime(bad), false, 'should reject: ' + bad);
  }
});

test('minute conversion round-trips and local date has the right shape', () => {
  assert.strictEqual(dt.toMinutes('10:15'), 615);
  assert.strictEqual(dt.fromMinutes(615), '10:15');
  assert.match(dt.localDate(), /^\d{4}-\d{2}-\d{2}$/);
  assert.match(dt.localTime(), /^\d{2}:\d{2}$/);
});

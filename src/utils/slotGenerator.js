const User = require('../models/User');
const Slot = require('../models/Slot');
const Leave = require('../models/Leave');
const Setting = require('../models/Setting');
const dt = require('./dateTime');

const DAYS_AHEAD = 14;
const DEFAULT_SHIFTS = [{ start: '10:00', end: '17:00' }];

async function slotLength() {
  const row = await Setting.findOne({ key: 'slotMinutes' });
  const v = row ? Number(row.value) : 10;
  return Number.isInteger(v) && v >= 5 && v <= 60 ? v : 10;
}

// Creates missing slots for the next 14 days from each doctor's work shifts.
// Skips Sundays and approved leave days. Safe to run many times (duplicates are ignored).
async function ensureSlots() {
  const len = await slotLength();
  const doctors = await User.find({ role: 'doctor', isActive: true });
  const leaves = await Leave.find({ status: 'approved', toDate: { $gte: dt.localDate() } });
  const today = dt.localDate();
  const nowM = dt.toMinutes(dt.localTime());

  for (const doc of doctors) {
    const shifts = doc.workShifts && doc.workShifts.length ? doc.workShifts : DEFAULT_SHIFTS;
    const mine = leaves.filter((l) => String(l.doctor) === String(doc._id));
    const rows = [];
    for (let i = 0; i <= DAYS_AHEAD; i++) {
      const date = dt.addDays(i);
      const d = new Date();
      d.setDate(d.getDate() + i);
      if (d.getDay() === 0) continue;
      if (mine.some((l) => date >= l.fromDate && date <= l.toDate)) continue;
      for (const sh of shifts) {
        for (let m = dt.toMinutes(sh.start); m + len <= dt.toMinutes(sh.end); m += len) {
          if (date === today && m <= nowM) continue;
          rows.push({ doctor: doc._id, date, startTime: dt.fromMinutes(m), endTime: dt.fromMinutes(m + len) });
        }
      }
    }
    try {
      await Slot.insertMany(rows, { ordered: false });
    } catch (err) {
      if (!(err.code === 11000 || err.writeErrors)) throw err; // duplicates are fine
    }
  }
  console.log('Slots checked for the next ' + DAYS_AHEAD + ' days (' + len + ' minute slots)');
}

module.exports = { ensureSlots };

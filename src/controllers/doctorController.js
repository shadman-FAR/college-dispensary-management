const Slot = require('../models/Slot');
const Appointment = require('../models/Appointment');
const Setting = require('../models/Setting');
const dt = require('../utils/dateTime');

const isId = (v) => typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v);
const bad = (res, errors) => res.status(400).json({ message: 'Validation failed', errors });
const STATUSES = ['pending', 'approved', 'rejected', 'completed', 'cancelled'];

async function slotMinutes() {
  const row = await Setting.findOne({ key: 'slotMinutes' });
  const v = row ? Number(row.value) : 10;
  return Number.isInteger(v) && v >= 5 && v <= 60 ? v : 10;
}

function apptView(a) {
  return {
    id: a._id,
    status: a.status,
    reason: a.reason,
    doctorRemark: a.doctorRemark,
    createdAt: a.createdAt,
    student: a.student
      ? { id: a.student._id, name: a.student.name, studentId: a.student.studentId, branchCode: a.student.branchCode }
      : null,
    slot: a.slot ? { id: a.slot._id, date: a.slot.date, startTime: a.slot.startTime, endTime: a.slot.endTime } : null,
  };
}

// ---------- Slots ----------
exports.listSlots = async (req, res, next) => {
  try {
    const slots = await Slot.find({ doctor: req.user.id, ...dt.upcomingFilter() })
      .sort({ date: 1, startTime: 1 })
      .limit(300);
    res.json({
      slots: slots.map((s) => ({ id: s._id, date: s.date, startTime: s.startTime, endTime: s.endTime, status: s.status })),
    });
  } catch (err) { next(err); }
};

exports.createSlots = async (req, res, next) => {
  try {
    const { date, startTime, endTime } = req.body || {};
    const errors = [];
    if (!dt.isValidDate(date)) errors.push('Choose a valid date');
    else if (date < dt.localDate()) errors.push('The date cannot be in the past');
    if (!dt.isValidTime(startTime) || !dt.isValidTime(endTime)) errors.push('Choose valid start and end times');
    else if (dt.toMinutes(endTime) <= dt.toMinutes(startTime)) errors.push('End time must be after start time');
    if (errors.length) return bad(res, errors);

    const len = await slotMinutes();
    const nowM = dt.toMinutes(dt.localTime());
    const candidates = [];
    for (let m = dt.toMinutes(startTime); m + len <= dt.toMinutes(endTime); m += len) candidates.push([m, m + len]);
    if (!candidates.length) return bad(res, ['The time window is shorter than one slot (' + len + ' minutes)']);
    if (candidates.length > 60) return bad(res, ['Too many slots at once (maximum 60). Use a shorter window.']);

    const existing = await Slot.find({ doctor: req.user.id, date });
    const free = candidates.filter(([s, e]) => {
      if (date === dt.localDate() && s <= nowM) return false; // already started
      return !existing.some((x) => s < dt.toMinutes(x.endTime) && dt.toMinutes(x.startTime) < e);
    });
    if (!free.length) {
      return res.status(409).json({ message: 'These times overlap slots you already have, or have already passed' });
    }

    await Slot.insertMany(
      free.map(([s, e]) => ({ doctor: req.user.id, date, startTime: dt.fromMinutes(s), endTime: dt.fromMinutes(e) }))
    );
    res.status(201).json({ created: free.length, skipped: candidates.length - free.length, slotMinutes: len });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Some of these slots already exist' });
    next(err);
  }
};

exports.deleteSlot = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid slot id' });
    // Only the owner's OPEN slots can be removed
    const r = await Slot.deleteOne({ _id: req.params.id, doctor: req.user.id, status: 'open' });
    if (!r.deletedCount) {
      return res.status(409).json({
        message: 'Only your open slots can be removed. Held or booked slots must be handled through their appointment.',
      });
    }
    res.json({ ok: true });
  } catch (err) { next(err); }
};

// ---------- Appointment requests ----------
exports.listAppointments = async (req, res, next) => {
  try {
    const filter = { doctor: req.user.id };
    if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
    const list = await Appointment.find(filter)
      .populate('student', 'name studentId branchCode')
      .populate('slot', 'date startTime endTime')
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ appointments: list.map(apptView) });
  } catch (err) { next(err); }
};

exports.decide = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid appointment id' });
    const { decision, remark } = req.body || {};
    const errors = [];
    if (decision !== 'approve' && decision !== 'reject') errors.push('Decision must be approve or reject');
    if (remark !== undefined && (typeof remark !== 'string' || remark.length > 300)) {
      errors.push('Remark must be text of at most 300 characters');
    }
    if (errors.length) return bad(res, errors);

    const update = { status: decision === 'approve' ? 'approved' : 'rejected' };
    if (remark && remark.trim()) update.doctorRemark = remark.trim();

    // One atomic step: only this doctor's PENDING request can be decided, and only once
    const appt = await Appointment.findOneAndUpdate(
      { _id: req.params.id, doctor: req.user.id, status: 'pending' },
      update,
      { returnDocument: 'after', runValidators: true }
    );
    if (!appt) return res.status(409).json({ message: 'This request was not found or has already been handled' });

    await Slot.updateOne({ _id: appt.slot }, { status: decision === 'approve' ? 'booked' : 'open' });
    res.json({ appointment: { id: appt._id, status: appt.status, doctorRemark: appt.doctorRemark } });
  } catch (err) { next(err); }
};





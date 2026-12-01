const User = require('../models/User');
const Slot = require('../models/Slot');
const Leave = require('../models/Leave');
const Appointment = require('../models/Appointment');
const dt = require('../utils/dateTime');

const isId = (v) => typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v);
const bad = (res, errors) => res.status(400).json({ message: 'Validation failed', errors });
const slotView = (s) => ({ id: s._id, date: s.date, startTime: s.startTime, endTime: s.endTime, status: s.status });

// ---------- Slots of one day ----------
exports.doctorDaySlots = async (req, res, next) => {
  try {
    const date = req.query.date;
    if (!dt.isValidDate(date)) return bad(res, ['Choose a valid date']);
    const slots = await Slot.find({ doctor: req.user.id, date }).sort({ startTime: 1 }).limit(200);
    res.json({ date, slots: slots.map(slotView) });
  } catch (err) { next(err); }
};

exports.studentDaySlots = async (req, res, next) => {
  try {
    const { doctor, date } = req.query;
    if (!isId(doctor)) return bad(res, ['Choose a doctor']);
    if (!dt.isValidDate(date) || date < dt.localDate() || date > dt.addDays(14)) {
      return bad(res, ['Choose a date within the next 14 days']);
    }
    const doc = await User.findOne({ _id: doctor, role: 'doctor', isActive: true });
    if (!doc) return res.status(404).json({ message: 'Doctor not found' });
    const onLeave = !!(await Leave.exists({ doctor, status: 'approved', fromDate: { $lte: date }, toDate: { $gte: date } }));
    const slots = onLeave ? [] : await Slot.find({ doctor, status: 'open', date, ...dt.upcomingFilter() }).sort({ startTime: 1 }).limit(200);
    res.json({
      doctor: { id: doc._id, name: doc.name, specialization: doc.specialization },
      date, onLeave, slots: slots.map(slotView),
    });
  } catch (err) { next(err); }
};

// ---------- Leave ----------
const leaveView = (l) => ({
  id: l._id, fromDate: l.fromDate, toDate: l.toDate, reason: l.reason, status: l.status,
  adminRemark: l.adminRemark, createdAt: l.createdAt,
  doctor: l.doctor && l.doctor.name ? { id: l.doctor._id, name: l.doctor.name } : undefined,
});

exports.myLeaves = async (req, res, next) => {
  try {
    const list = await Leave.find({ doctor: req.user.id }).sort({ createdAt: -1 }).limit(50);
    res.json({ leaves: list.map(leaveView) });
  } catch (err) { next(err); }
};

exports.requestLeave = async (req, res, next) => {
  try {
    const { fromDate, toDate, reason } = req.body || {};
    const errors = [];
    if (!dt.isValidDate(fromDate) || !dt.isValidDate(toDate)) errors.push('Choose valid dates');
    else {
      if (fromDate < dt.localDate()) errors.push('Leave cannot start in the past');
      if (toDate < fromDate) errors.push('End date must be on or after the start date');
      const days = (new Date(toDate) - new Date(fromDate)) / 86400000 + 1;
      if (days > 30) errors.push('Leave can be at most 30 days');
    }
    if (typeof reason !== 'string' || reason.trim().length < 3 || reason.trim().length > 200) {
      errors.push('Reason must be 3 to 200 characters');
    }
    if (errors.length) return bad(res, errors);

    const overlap = await Leave.exists({
      doctor: req.user.id, status: { $in: ['pending', 'approved'] },
      fromDate: { $lte: toDate }, toDate: { $gte: fromDate },
    });
    if (overlap) return res.status(409).json({ message: 'You already have a leave request for these dates' });

    const l = await Leave.create({ doctor: req.user.id, fromDate, toDate, reason: reason.trim() });
    res.status(201).json({ leave: leaveView(l) });
  } catch (err) { next(err); }
};

exports.cancelLeave = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
    const l = await Leave.findOneAndUpdate(
      { _id: req.params.id, doctor: req.user.id, status: 'pending' },
      { status: 'cancelled' }, { returnDocument: 'after' });
    if (!l) return res.status(409).json({ message: 'Only your pending requests can be cancelled' });
    res.json({ leave: leaveView(l) });
  } catch (err) { next(err); }
};

exports.adminLeaves = async (req, res, next) => {
  try {
    const list = await Leave.find().populate('doctor', 'name').sort({ createdAt: -1 }).limit(100);
    res.json({ leaves: list.map(leaveView) });
  } catch (err) { next(err); }
};

exports.decideLeave = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
    const { decision, remark } = req.body || {};
    const errors = [];
    if (decision !== 'approve' && decision !== 'reject') errors.push('Decision must be approve or reject');
    if (remark !== undefined && (typeof remark !== 'string' || remark.length > 200)) errors.push('Remark must be at most 200 characters');
    if (errors.length) return bad(res, errors);

    const update = { status: decision === 'approve' ? 'approved' : 'rejected' };
    if (remark && remark.trim()) update.adminRemark = remark.trim();
    const leave = await Leave.findOneAndUpdate({ _id: req.params.id, status: 'pending' }, update, { returnDocument: 'after' });
    if (!leave) return res.status(409).json({ message: 'This request was not found or is already decided' });

    let cancelled = 0;
    if (decision === 'approve') {
      // Cancel appointments in the leave period and remove those slots
      const slots = await Slot.find({ doctor: leave.doctor, date: { $gte: leave.fromDate, $lte: leave.toDate } }).select('_id');
      const ids = slots.map((s) => s._id);
      const r = await Appointment.updateMany(
        { slot: { $in: ids }, status: { $in: ['pending', 'approved'] } },
        { status: 'cancelled', doctorRemark: 'Doctor is on approved leave. Please book another slot.' });
      cancelled = r.modifiedCount || 0;
      const keep = await Appointment.distinct('slot', { slot: { $in: ids }, status: 'completed' });
      await Slot.deleteMany({ _id: { $in: ids, $nin: keep } });
    }
    res.json({ leave: leaveView(leave), cancelledAppointments: cancelled });
  } catch (err) { next(err); }
};

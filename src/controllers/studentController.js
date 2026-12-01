const User = require('../models/User');
const Slot = require('../models/Slot');
const Appointment = require('../models/Appointment');
const MedicalRecord = require('../models/MedicalRecord');
const dt = require('../utils/dateTime');

const WINDOW_DAYS = 14;
const MAX_PENDING = 3;
const isId = (v) => typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v);
const bad = (res, errors) => res.status(400).json({ message: 'Validation failed', errors });

function apptView(a) {
  return {
    id: a._id,
    status: a.status,
    reason: a.reason,
    doctorRemark: a.doctorRemark,
    createdAt: a.createdAt,
    doctor: a.doctor ? { name: a.doctor.name, specialization: a.doctor.specialization } : null,
    slot: a.slot ? { date: a.slot.date, startTime: a.slot.startTime, endTime: a.slot.endTime } : null,
  };
}

// ---------- Availability ----------
exports.listDoctors = async (req, res, next) => {
  try {
    const doctors = await User.find({ role: 'doctor', isActive: true }).sort({ name: 1 });
    const open = await Slot.find({
      doctor: { $in: doctors.map((d) => d._id) },
      status: 'open',
      date: { $lte: dt.addDays(WINDOW_DAYS) },
      ...dt.upcomingFilter(),
    }).select('doctor').limit(2000);
    const counts = {};
    open.forEach((s) => { counts[String(s.doctor)] = (counts[String(s.doctor)] || 0) + 1; });
    res.json({
      doctors: doctors.map((d) => ({
        id: d._id, name: d.name, specialization: d.specialization, openSlots: counts[String(d._id)] || 0,
      })),
    });
  } catch (err) { next(err); }
};

exports.listSlots = async (req, res, next) => {
  try {
    const active = await User.find({ role: 'doctor', isActive: true }).select('_id');
    let ids = active.map((d) => d._id.toString());
    if (req.query.doctor !== undefined) {
      if (!isId(req.query.doctor)) return res.status(400).json({ message: 'Invalid doctor id' });
      ids = ids.filter((i) => i === req.query.doctor);
    }
    const slots = await Slot.find({
      doctor: { $in: ids },
      status: 'open',
      date: { $lte: dt.addDays(WINDOW_DAYS) },
      ...dt.upcomingFilter(),
    }).populate('doctor', 'name specialization').sort({ date: 1, startTime: 1 }).limit(200);

    res.json({
      slots: slots.map((s) => ({
        id: s._id, date: s.date, startTime: s.startTime, endTime: s.endTime,
        doctor: s.doctor ? { id: s.doctor._id, name: s.doctor.name, specialization: s.doctor.specialization } : null,
      })),
    });
  } catch (err) { next(err); }
};

// ---------- Booking ----------
exports.book = async (req, res, next) => {
  try {
    const { slotId, reason } = req.body || {};
    const errors = [];
    if (!isId(slotId)) errors.push('Choose a valid slot');
    if (typeof reason !== 'string' || reason.trim().length < 3 || reason.trim().length > 300) {
      errors.push('Reason must be 3 to 300 characters');
    }
    if (errors.length) return bad(res, errors);

    const mineIds = (await Appointment.find({ student: req.user.id, status: 'approved' }).select('slot')).map((a) => a.slot);
    const pending = await Slot.countDocuments({ _id: { $in: mineIds }, ...dt.upcomingFilter() });
    if (pending >= MAX_PENDING) {
      return res.status(409).json({ message: 'You already have ' + MAX_PENDING + ' upcoming appointments. Cancel one or finish a visit first.' });
    }

    // Atomic hold: only one student can move this slot from open to held
    const slot = await Slot.findOneAndUpdate(
      { _id: slotId, status: 'open', ...dt.upcomingFilter() },
      { status: 'booked' },
      { returnDocument: 'after' }
    );
    if (!slot) return res.status(409).json({ message: 'That slot is no longer available. Please choose another.' });

    const doctor = await User.findOne({ _id: slot.doctor, role: 'doctor', isActive: true });
    if (!doctor) {
      await Slot.updateOne({ _id: slot._id }, { status: 'open' });
      return res.status(409).json({ message: 'That doctor is not available right now' });
    }

    let appt;
    try {
      appt = await Appointment.create({
        student: req.user.id, doctor: slot.doctor, slot: slot._id, reason: reason.trim(), status: 'approved',
      });
    } catch (err) {
      await Slot.updateOne({ _id: slot._id, status: 'booked' }, { status: 'open' }); // release the hold
      throw err;
    }
    res.status(201).json({ appointment: { id: appt._id, status: appt.status } });
  } catch (err) { next(err); }
};

// ---------- Tracking ----------
exports.listMine = async (req, res, next) => {
  try {
    const list = await Appointment.find({ student: req.user.id })
      .populate('doctor', 'name specialization')
      .populate('slot', 'date startTime endTime')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ appointments: list.map(apptView) });
  } catch (err) { next(err); }
};

exports.cancel = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid appointment id' });
    const appt = await Appointment.findOneAndUpdate(
      { _id: req.params.id, student: req.user.id, status: { $in: ['pending', 'approved'] } },
      { status: 'cancelled' },
      { returnDocument: 'after' }
    );
    if (!appt) return res.status(409).json({ message: 'This appointment cannot be cancelled' });
    await Slot.updateOne({ _id: appt.slot }, { status: 'open' });
    res.json({ appointment: { id: appt._id, status: appt.status } });
  } catch (err) { next(err); }
};

// ---------- Own medical history ----------
// No id parameter on purpose: it always returns the logged-in student's records only.
exports.history = async (req, res, next) => {
  try {
    const records = await MedicalRecord.find({ student: req.user.id })
      .populate('doctor', 'name')
      .sort({ visitDate: -1 })
      .limit(100);
    res.json({
      records: records.map((r) => ({
        id: r._id, visitDate: r.visitDate, doctor: r.doctor ? r.doctor.name : null,
        diagnosis: r.diagnosis, notes: r.notes, prescription: r.prescription,
      })),
    });
  } catch (err) { next(err); }
};






const User = require('../models/User');
const Coordinator = require('../models/Coordinator');
const Appointment = require('../models/Appointment');
const MedicalRecord = require('../models/MedicalRecord');
const Notice = require('../models/Notice');
const dt = require('../utils/dateTime');
const { sendMail } = require('../utils/mailer');

const CATEGORIES = ['illness', 'injury', 'post-procedure', 'other'];
const isId = (v) => typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v);
const bad = (res, errors) => res.status(400).json({ message: 'Validation failed', errors });
const optText = (v, max) => v === undefined || v === null || v === '' || (typeof v === 'string' && v.length <= max);

function noticeView(n) {
  return {
    id: n._id,
    studentName: n.studentName,
    studentId: n.studentIdText,
    branchCode: n.branchCode,
    reasonCategory: n.reasonCategory,
    restDays: n.restDays,
    startDate: n.startDate,
    status: n.status,
    sentAt: n.createdAt,
    coordinator: n.coordinator && n.coordinator.name ? n.coordinator.name : null,
  };
}

// ---------- Doctor: consultation ----------
exports.consult = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid appointment id' });
    const { diagnosis, notes, prescription } = req.body || {};
    const errors = [];
    if (typeof diagnosis !== 'string' || diagnosis.trim().length < 3 || diagnosis.trim().length > 300) {
      errors.push('Diagnosis must be 3 to 300 characters');
    }
    if (!optText(notes, 2000)) errors.push('Notes must be at most 2000 characters');
    if (!optText(prescription, 500)) errors.push('Prescription must be at most 500 characters');
    if (errors.length) return bad(res, errors);

    // Step 1: atomically mark this doctor's APPROVED appointment as completed (only once)
    const appt = await Appointment.findOneAndUpdate(
      { _id: req.params.id, doctor: req.user.id, status: 'approved' },
      { status: 'completed' },
      { returnDocument: 'after' }
    );
    if (!appt) {
      return res.status(409).json({ message: 'Only your approved appointments can be completed (it may already be done)' });
    }

    // Step 2: save the record; undo step 1 if it fails
    let record;
    try {
      record = await MedicalRecord.create({
        student: appt.student,
        doctor: req.user.id,
        appointment: appt._id,
        diagnosis: diagnosis.trim(),
        notes: notes ? notes.trim() : undefined,
        prescription: prescription ? prescription.trim() : undefined,
      });
    } catch (err) {
      await Appointment.updateOne({ _id: appt._id }, { status: 'approved' });
      throw err;
    }
    res.status(201).json({ record: { id: record._id } });
  } catch (err) { next(err); }
};

// ---------- Doctor: view history of a student they have seen ----------
exports.studentHistory = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid student id' });
    const linked = await Appointment.exists({ doctor: req.user.id, student: req.params.id });
    if (!linked) return res.status(403).json({ message: 'You can only view students who have booked with you' });

    const records = await MedicalRecord.find({ student: req.params.id })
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

// ---------- Doctor: send a bed-rest notice ----------
exports.sendNotice = async (req, res, next) => {
  try {
    const { appointmentId, reasonCategory, restDays, startDate } = req.body || {};
    const errors = [];
    if (!isId(appointmentId)) errors.push('Choose a valid appointment');
    if (!CATEGORIES.includes(reasonCategory)) errors.push('Choose a reason category');
    if (!Number.isInteger(restDays) || restDays < 1 || restDays > 30) errors.push('Rest duration must be a whole number from 1 to 30 days');
    if (!dt.isValidDate(startDate)) errors.push('Choose a valid start date');
    else if (startDate < dt.localDate() || startDate > dt.addDays(14)) errors.push('Start date must be within the next 14 days');
    if (errors.length) return bad(res, errors);

    // The visit must belong to this doctor and the consultation must be recorded first
    const appt = await Appointment.findOne({ _id: appointmentId, doctor: req.user.id, status: 'completed' });
    if (!appt) return res.status(409).json({ message: 'Record the consultation first. Notices can only follow a completed visit of yours.' });
    if (await Notice.exists({ appointment: appt._id })) {
      return res.status(409).json({ message: 'A notice was already sent for this visit' });
    }

    // Student details and coordinator come from the database, never from the browser
    const student = await User.findOne({ _id: appt.student, role: 'student' });
    if (!student) return res.status(409).json({ message: 'Student account not found' });
    const coordinator = await Coordinator.findOne({ branchCode: student.branchCode, isActive: true });
    if (!coordinator) {
      return res.status(409).json({ message: 'No active coordinator is set for branch ' + String(student.branchCode).toUpperCase() + '. Ask the administrator.' });
    }

    const notice = await Notice.create({
      student: student._id, doctor: req.user.id, coordinator: coordinator._id, appointment: appt._id,
      studentName: student.name, studentIdText: student.studentId, branchCode: student.branchCode,
      reasonCategory, restDays, startDate,
    });
    const mail = await sendMail(coordinator.email, 'Bed-rest notice for a student of your branch', 'Student: ' + student.name + ' (' + String(student.studentId).toUpperCase() + ')\nBranch: ' + String(student.branchCode).toUpperCase() + '\nReason category: ' + reasonCategory + '\nRest: ' + restDays + ' day(s) starting ' + startDate + '\n\nThis is a confidential, minimal notice. Please use it only to excuse the absence.');
    res.status(201).json({ notice: { id: notice._id, coordinator: coordinator.name, restDays, startDate, emailSent: mail.sent } });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'A notice was already sent for this visit' });
    next(err);
  }
};

exports.listDoctorNotices = async (req, res, next) => {
  try {
    const list = await Notice.find({ doctor: req.user.id }).populate('coordinator', 'name').sort({ createdAt: -1 }).limit(100);
    res.json({ notices: list.map(noticeView) });
  } catch (err) { next(err); }
};

// ---------- Coordinator ----------
async function myCoordinatorId(userId) {
  const u = await User.findById(userId);
  return u && u.coordinatorRef ? u.coordinatorRef : null;
}

exports.coordinatorNotices = async (req, res, next) => {
  try {
    const ref = await myCoordinatorId(req.user.id);
    if (!ref) return res.status(403).json({ message: 'This login is not linked to a coordinator record' });
    const list = await Notice.find({ coordinator: ref }).sort({ createdAt: -1 }).limit(200);
    res.json({ notices: list.map(noticeView) });
  } catch (err) { next(err); }
};

exports.acknowledge = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid notice id' });
    const ref = await myCoordinatorId(req.user.id);
    if (!ref) return res.status(403).json({ message: 'This login is not linked to a coordinator record' });
    const n = await Notice.findOneAndUpdate(
      { _id: req.params.id, coordinator: ref, status: 'sent' },
      { status: 'acknowledged' },
      { returnDocument: 'after' }
    );
    if (!n) return res.status(409).json({ message: 'Notice not found or already acknowledged' });
    res.json({ notice: { id: n._id, status: n.status } });
  } catch (err) { next(err); }
};

// ---------- Student: notices about themselves ----------
exports.studentNotices = async (req, res, next) => {
  try {
    const list = await Notice.find({ student: req.user.id }).populate('coordinator', 'name').sort({ createdAt: -1 }).limit(100);
    res.json({ notices: list.map(noticeView) });
  } catch (err) { next(err); }
};


require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../src/config/db');
const dt = require('../src/utils/dateTime');
const { ensureSlots } = require('../src/utils/slotGenerator');

const User = require('../src/models/User');
const Coordinator = require('../src/models/Coordinator');
const Setting = require('../src/models/Setting');
const Slot = require('../src/models/Slot');
const Appointment = require('../src/models/Appointment');
const MedicalRecord = require('../src/models/MedicalRecord');
const Notice = require('../src/models/Notice');
const Leave = require('../src/models/Leave');

const SAMPLE_PASSWORD = 'Test@1234'; // test data only

(async () => {
  try {
    if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed in production');
    await connectDB();
    await Promise.all([
      User.deleteMany({}), Coordinator.deleteMany({}), Setting.deleteMany({}), Slot.deleteMany({}),
      Appointment.deleteMany({}), MedicalRecord.deleteMany({}), Notice.deleteMany({}), Leave.deleteMany({}),
    ]);
    const passwordHash = await bcrypt.hash(SAMPLE_PASSWORD, 10);

    const [admin, drAsha, drRavi] = await User.create([
      { role: 'admin', name: 'System Admin', email: 'admin@college.test', passwordHash },
      { role: 'doctor', name: 'Dr. Asha Mehta', email: 'asha@college.test', specialization: 'General Physician',
        workShifts: [{ start: '10:00', end: '17:00' }], passwordHash },
      { role: 'doctor', name: 'Dr. Ravi Kulkarni', email: 'ravi@college.test', specialization: 'Physician',
        workShifts: [{ start: '08:00', end: '10:00' }, { start: '17:00', end: '19:00' }], passwordHash },
    ]);

    const [s1, s2, s3] = await User.create([
      { role: 'student', name: 'Shadman Farooqui', studentId: '2023bit018', admissionYear: 2023, branchCode: 'bit', contactEmail: 'shadmanfarooqui64@gmail.com', passwordHash },
      { role: 'student', name: 'Abdul Rahman', studentId: '2023bcs100', admissionYear: 2023, branchCode: 'bcs', contactEmail: 'abdul.rahman@college.test', passwordHash },
      { role: 'student', name: 'Abdul Wase', studentId: '2023bme001', admissionYear: 2023, branchCode: 'bme', contactEmail: 'abdul.wase@college.test', passwordHash },
    ]);

    const coordinators = await Coordinator.create([
      { name: 'Prof. A. M. Fajge', email: 'shadmanfarooqui64@gmail.com', phone: '9000000001', branchCode: 'bit', department: 'Information Technology' },
      { name: 'Prof. Namita G S', email: 'namita@college.test', phone: '9000000002', branchCode: 'bcs', department: 'Computer Science' },
      { name: 'Prof. Jeet Patil', email: 'jeet@college.test', phone: '9000000003', branchCode: 'bme', department: 'Mechanical Engineering' },
      { name: 'Prof. Anwar Siddiqui', email: 'anwar@college.test', phone: '9000000004', branchCode: 'bce', department: 'Civil Engineering' },
    ]);

    await Setting.create([
      { key: 'clinicName', value: 'College Dispensary', description: 'Display name' },
      { key: 'slotMinutes', value: 10, description: 'Default appointment slot length' },
      { key: 'studentIdRegex', value: process.env.STUDENT_ID_REGEX, description: 'Allowed student ID format' },
    ]);

    await ensureSlots();
    const first = await Slot.find({ doctor: drAsha._id, date: { $gt: dt.localDate() } }).sort({ date: 1, startTime: 1 }).limit(2);
    await Slot.updateOne({ _id: first[0]._id }, { status: 'booked' });
    await Slot.updateOne({ _id: first[1]._id }, { status: 'booked' });

    const [apptApproved] = await Appointment.create([
      { student: s1._id, doctor: drAsha._id, slot: first[0]._id, reason: 'Fever since two days', status: 'approved' },
      { student: s2._id, doctor: drAsha._id, slot: first[1]._id, reason: 'Headache', status: 'approved' },
    ]);
    await MedicalRecord.create({
      student: s1._id, doctor: drAsha._id, appointment: apptApproved._id,
      diagnosis: 'Viral fever (SAMPLE DATA)', notes: 'Sample note for testing only', prescription: 'Sample prescription',
    });
    await Notice.create({
      student: s1._id, doctor: drAsha._id, coordinator: coordinators[0]._id,
      studentName: s1.name, studentIdText: s1.studentId, branchCode: s1.branchCode,
      reasonCategory: 'illness', restDays: 2, startDate: dt.addDays(1),
    });

    console.log('Seed complete.');
    console.log('Users:', await User.countDocuments());
    console.log('Coordinators:', await Coordinator.countDocuments());
    console.log('Slots:', await Slot.countDocuments());
    console.log('Appointments:', await Appointment.countDocuments());
    console.log('Test password for all accounts:', SAMPLE_PASSWORD);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();



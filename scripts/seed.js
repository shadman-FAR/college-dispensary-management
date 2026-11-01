require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../src/config/db');

const User = require('../src/models/User');
const Coordinator = require('../src/models/Coordinator');
const Setting = require('../src/models/Setting');
const Slot = require('../src/models/Slot');
const Appointment = require('../src/models/Appointment');
const MedicalRecord = require('../src/models/MedicalRecord');
const Notice = require('../src/models/Notice');

const SAMPLE_PASSWORD = 'Test@1234'; // test data only

function dayOffset(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

(async () => {
  try {
    if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed in production');
    await connectDB();

    // WARNING: wipes these collections (development database only)
    await Promise.all([
      User.deleteMany({}), Coordinator.deleteMany({}), Setting.deleteMany({}),
      Slot.deleteMany({}), Appointment.deleteMany({}),
      MedicalRecord.deleteMany({}), Notice.deleteMany({}),
    ]);

    const passwordHash = await bcrypt.hash(SAMPLE_PASSWORD, 10);

    const [admin, drAsha, drRavi] = await User.create([
      { role: 'admin', name: 'System Admin', email: 'admin@college.test', passwordHash },
      { role: 'doctor', name: 'Dr. Asha Mehta', email: 'asha@college.test', specialization: 'General Physician', passwordHash },
      { role: 'doctor', name: 'Dr. Ravi Kulkarni', email: 'ravi@college.test', specialization: 'Physician', passwordHash },
    ]);

    const [s1, s2, s3, s4] = await User.create([
      { role: 'student', name: 'Aarav Sharma', studentId: '2023bit018', admissionYear: 2023, branchCode: 'bit', passwordHash },
      { role: 'student', name: 'Isha Patil', studentId: '2023bcs007', admissionYear: 2023, branchCode: 'bcs', passwordHash },
      { role: 'student', name: 'Kabir Singh', studentId: '2022bme021', admissionYear: 2022, branchCode: 'bme', passwordHash },
      { role: 'student', name: 'Meera Nair', studentId: '2024bee033', admissionYear: 2024, branchCode: 'bee', passwordHash },
    ]);

    const coordinators = await Coordinator.create([
      { name: 'Prof. N. Joshi', email: 'joshi@college.test', phone: '9000000001', branchCode: 'bit', department: 'Information Technology' },
      { name: 'Prof. S. Rao', email: 'rao@college.test', phone: '9000000002', branchCode: 'bcs', department: 'Computer Science' },
      { name: 'Prof. P. Desai', email: 'desai@college.test', phone: '9000000003', branchCode: 'bme', department: 'Mechanical Engineering' },
      { name: 'Prof. L. Iyer', email: 'iyer@college.test', phone: '9000000004', branchCode: 'bee', department: 'Electrical Engineering' },
    ]);

    await Setting.create([
      { key: 'clinicName', value: 'College Dispensary', description: 'Display name' },
      { key: 'slotMinutes', value: 15, description: 'Default appointment slot length' },
      { key: 'studentIdRegex', value: process.env.STUDENT_ID_REGEX, description: 'Allowed student ID format' },
    ]);

    const slots = await Slot.create([
      { doctor: drAsha._id, date: dayOffset(1), startTime: '10:00', endTime: '10:15', status: 'booked' },
      { doctor: drAsha._id, date: dayOffset(1), startTime: '10:15', endTime: '10:30', status: 'held' },
      { doctor: drAsha._id, date: dayOffset(1), startTime: '10:30', endTime: '10:45', status: 'open' },
      { doctor: drRavi._id, date: dayOffset(2), startTime: '14:00', endTime: '14:15', status: 'open' },
      { doctor: drRavi._id, date: dayOffset(2), startTime: '14:15', endTime: '14:30', status: 'open' },
    ]);

    const [apptApproved] = await Appointment.create([
      { student: s1._id, doctor: drAsha._id, slot: slots[0]._id, reason: 'Fever since two days', status: 'approved' },
      { student: s2._id, doctor: drAsha._id, slot: slots[1]._id, reason: 'Headache', status: 'pending' },
    ]);

    await MedicalRecord.create({
      student: s1._id, doctor: drAsha._id, appointment: apptApproved._id,
      diagnosis: 'Viral fever (SAMPLE DATA)', notes: 'Sample note for testing only', prescription: 'Sample prescription',
    });

    await Notice.create({
      student: s1._id, doctor: drAsha._id, coordinator: coordinators[0]._id,
      studentName: s1.name, studentIdText: s1.studentId, branchCode: s1.branchCode,
      reasonCategory: 'illness', restDays: 2, startDate: dayOffset(1),
    });

    console.log('Seed complete.');
    console.log('Users:', await User.countDocuments());
    console.log('Coordinators:', await Coordinator.countDocuments());
    console.log('Slots:', await Slot.countDocuments());
    console.log('Appointments:', await Appointment.countDocuments());
    console.log('Medical records:', await MedicalRecord.countDocuments());
    console.log('Notices:', await Notice.countDocuments());
    console.log('Test password for all accounts:', SAMPLE_PASSWORD);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();

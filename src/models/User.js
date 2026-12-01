const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['student', 'doctor', 'admin', 'coordinator'], required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
    contactEmail: { type: String, lowercase: true, trim: true },
    studentId: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
    admissionYear: Number,
    branchCode: { type: String, lowercase: true, trim: true },
    specialization: { type: String, trim: true },
    phone: { type: String, trim: true },
    workShifts: [{ _id: false, start: String, end: String }],
    coordinatorRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Coordinator' },
    passwordHash: { type: String, required: true, select: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.pre('validate', function () {
  if (this.role === 'student' && !this.studentId) {
    this.invalidate('studentId', 'Student ID is required for students');
  }
  if (this.role !== 'student' && !this.email) {
    this.invalidate('email', 'Email is required for doctors, coordinators and admins');
  }
  if (this.role === 'coordinator' && !this.coordinatorRef) {
    this.invalidate('coordinatorRef', 'A coordinator login must be linked to a coordinator record');
  }
});

module.exports = mongoose.model('User', userSchema);

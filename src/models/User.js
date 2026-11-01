const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['student', 'doctor', 'admin'], required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
    studentId: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
    admissionYear: Number,
    branchCode: { type: String, lowercase: true, trim: true },
    specialization: { type: String, trim: true },
    phone: { type: String, trim: true },
    passwordHash: { type: String, required: true, select: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Students must have an ID; doctors and admins must have an email.
// No "next" parameter: newer Mongoose versions do not pass one.
userSchema.pre('validate', function () {
  if (this.role === 'student' && !this.studentId) {
    this.invalidate('studentId', 'Student ID is required for students');
  }
  if (this.role !== 'student' && !this.email) {
    this.invalidate('email', 'Email is required for doctors and admins');
  }
});

module.exports = mongoose.model('User', userSchema);

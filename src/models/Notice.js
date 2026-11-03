const mongoose = require('mongoose');

// PRIVACY: this model deliberately has NO diagnosis or notes field.
// A notice carries only what a coordinator needs to know.
const noticeSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    coordinator: { type: mongoose.Schema.Types.ObjectId, ref: 'Coordinator', required: true },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', unique: true, sparse: true },
    studentName: { type: String, required: true },
    studentIdText: { type: String, required: true },
    branchCode: { type: String, required: true },
    reasonCategory: {
      type: String,
      enum: ['illness', 'injury', 'post-procedure', 'other'],
      required: true,
    },
    restDays: { type: Number, required: true, min: 1, max: 30 },
    startDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    status: { type: String, enum: ['sent', 'acknowledged'], default: 'sent' },
  },
  { timestamps: true }
);

noticeSchema.index({ coordinator: 1, createdAt: -1 });

module.exports = mongoose.model('Notice', noticeSchema);

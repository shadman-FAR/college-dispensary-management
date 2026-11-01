const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    slot: { type: mongoose.Schema.Types.ObjectId, ref: 'Slot', required: true },
    reason: { type: String, required: true, trim: true, maxlength: 300 },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'completed', 'cancelled'],
      default: 'pending',
    },
    doctorRemark: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

appointmentSchema.index({ student: 1, createdAt: -1 });
appointmentSchema.index({ doctor: 1, status: 1 });

module.exports = mongoose.model('Appointment', appointmentSchema);

const mongoose = require('mongoose');

const leaveSchema = new mongoose.Schema(
  {
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fromDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    toDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    reason: { type: String, required: true, trim: true, maxlength: 200 },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'cancelled'], default: 'pending' },
    adminRemark: { type: String, trim: true, maxlength: 200 },
  },
  { timestamps: true }
);
leaveSchema.index({ doctor: 1, fromDate: 1 });

module.exports = mongoose.model('Leave', leaveSchema);

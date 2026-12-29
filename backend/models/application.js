const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['Applied', 'Shortlisted', 'Interview', 'Offered', 'Rejected'],
      default: 'Applied',
    },
    appliedDate: { type: Date, default: Date.now },
    interviewDate: Date,
    ctc: String,
    location: String,
    notes: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Application', applicationSchema);
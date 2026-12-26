/**
 * Mongoose model tracking student campus service requests (certificates, passes).
 * Created/cancelled by students and reviewed by Admin via campusController.js.
 */
const mongoose = require('mongoose');

const serviceRequestSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Student reference is required'],
  },
  category: {
    type: String,
    enum: {
      values: [
        'Bonafide Certificate',
        'Official Transcript',
        'ID Card Reissue',
        'Fee Clearance Letter',
        'Hostel / Transport Pass',
        'Other',
      ],
      message: 'Please select a valid service category',
    },
    required: [true, 'Service category is required'],
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
    minlength: [3, 'Subject must be at least 3 characters'],
    maxlength: [120, 'Subject cannot exceed 120 characters'],
  },
  details: {
    type: String,
    required: [true, 'Request details are required'],
    trim: true,
    minlength: [5, 'Details must be at least 5 characters'],
    maxlength: [600, 'Details cannot exceed 600 characters'],
  },
  priority: {
    type: String,
    enum: ['normal', 'urgent'],
    default: 'normal',
  },
  status: {
    type: String,
    enum: ['pending', 'in_review', 'approved', 'ready', 'rejected'],
    default: 'pending',
  },
  adminNote: {
    type: String,
    trim: true,
    maxlength: [400, 'Admin note cannot exceed 400 characters'],
    default: '',
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

serviceRequestSchema.index({ student: 1, createdAt: -1 });
serviceRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('ServiceRequest', serviceRequestSchema);

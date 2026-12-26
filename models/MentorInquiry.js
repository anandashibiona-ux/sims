/**
 * Mongoose model storing student inquiries sent to mentors and faculty replies.
 * Access is scoped by role in controllers/campusController.js.
 */
const mongoose = require('mongoose');

const mentorInquirySchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Student reference is required'],
  },
  mentor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Mentor',
    required: [true, 'Mentor reference is required'],
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
    minlength: [3, 'Subject must be at least 3 characters'],
    maxlength: [120, 'Subject cannot exceed 120 characters'],
  },
  message: {
    type: String,
    required: [true, 'Message is required'],
    trim: true,
    minlength: [5, 'Message must be at least 5 characters'],
    maxlength: [800, 'Message cannot exceed 800 characters'],
  },
  status: {
    type: String,
    enum: ['open', 'replied', 'resolved'],
    default: 'open',
  },
  reply: {
    type: String,
    trim: true,
    maxlength: [800, 'Reply cannot exceed 800 characters'],
    default: '',
  },
  repliedAt: {
    type: Date,
    default: null,
  },
  repliedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

mentorInquirySchema.index({ student: 1, createdAt: -1 });
mentorInquirySchema.index({ mentor: 1, createdAt: -1 });
mentorInquirySchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('MentorInquiry', mentorInquirySchema);

/**
 * Mongoose model for faculty advisors and mentors listed in the mentor directory.
 * Linked optionally to User accounts and referenced by MentorInquiry.
 */
const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const mentorSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  name: {
    type: String,
    required: [true, 'Mentor name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  email: {
    type: String,
    required: [true, 'Mentor email is required'],
    lowercase: true,
    trim: true,
    maxlength: [254, 'Email cannot exceed 254 characters'],
    match: [EMAIL_REGEX, 'Please provide a valid email address'],
  },
  department: {
    type: String,
    required: [true, 'Department is required'],
    trim: true,
    minlength: [2, 'Department must be at least 2 characters'],
    maxlength: [100, 'Department cannot exceed 100 characters'],
  },
  designation: {
    type: String,
    trim: true,
    maxlength: [80, 'Designation cannot exceed 80 characters'],
    default: 'Faculty Advisor',
  },
  officeHours: {
    type: String,
    trim: true,
    maxlength: [80, 'Office hours cannot exceed 80 characters'],
    default: 'Mon – Fri · 2:00 PM – 4:00 PM',
  },
  officeRoom: {
    type: String,
    trim: true,
    maxlength: [60, 'Office room cannot exceed 60 characters'],
    default: 'Faculty Block',
  },
  specialization: {
    type: String,
    trim: true,
    maxlength: [140, 'Specialization cannot exceed 140 characters'],
    default: '',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

mentorSchema.index({ isActive: -1, name: 1 });
mentorSchema.index({ isActive: 1, department: 1, createdAt: 1 });
mentorSchema.index({ user: 1 }, { unique: true, partialFilterExpression: { user: { $type: 'objectId' } } });

module.exports = mongoose.model('Mentor', mentorSchema);

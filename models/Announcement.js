/**
 * Mongoose model for role-scoped campus announcements (all, students, faculty).
 * Read and managed by controllers/announcementController.js and admin stats.
 */
const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Announcement title is required'],
    trim: true,
    minlength: [3, 'Title must be at least 3 characters'],
    maxlength: [120, 'Title cannot exceed 120 characters'],
  },
  body: {
    type: String,
    required: [true, 'Announcement body is required'],
    trim: true,
    minlength: [1, 'Body is required'],
    maxlength: [2000, 'Body cannot exceed 2000 characters'],
  },
  audience: {
    type: String,
    enum: {
      values: ['all', 'students', 'faculty'],
      message: 'Audience must be all, students, or faculty',
    },
    default: 'all',
    lowercase: true,
    trim: true,
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Author is required'],
  },
  pinned: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

announcementSchema.index({ pinned: -1, createdAt: -1 });
announcementSchema.index({ audience: 1, pinned: -1, createdAt: -1 });

module.exports = mongoose.model('Announcement', announcementSchema);

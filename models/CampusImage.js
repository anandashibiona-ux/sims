/**
 * Mongoose model for Admin-uploaded Campus Showcase background cover images.
 * Used as selectable profile cover backdrops by Student, Faculty, and Admin users.
 */
const mongoose = require('mongoose');

const campusImageSchema = new mongoose.Schema({
  title: {
    type: String,
    trim: true,
    minlength: [2, 'Title must be at least 2 characters'],
    maxlength: [80, 'Title cannot exceed 80 characters'],
    default: 'Campus photo',
  },
  filePath: {
    type: String,
    required: [true, 'File path is required'],
    trim: true,
  },
  mimeType: {
    type: String,
    required: [true, 'MIME type is required'],
    enum: ['image/jpeg', 'image/png', 'image/webp'],
  },
  size: {
    type: Number,
    required: [true, 'File size is required'],
    min: 1,
    max: 5 * 1024 * 1024,
  },
  data: {
    type: Buffer,
    select: false,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  sortOrder: {
    type: Number,
    default: 0,
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Uploader user reference is required'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

campusImageSchema.index({ isActive: 1, sortOrder: 1, createdAt: 1 });
campusImageSchema.index({ sortOrder: 1, createdAt: 1 });

module.exports = mongoose.model('CampusImage', campusImageSchema);

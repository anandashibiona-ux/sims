/**
 * Mongoose model storing academic calendar entries (exams, holidays, deadlines).
 * Published by Admin and queried by all authenticated portal roles.
 */
const mongoose = require('mongoose');

const calendarItemSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Event title is required'],
    trim: true,
    minlength: [2, 'Title must be at least 2 characters'],
    maxlength: [100, 'Title cannot exceed 100 characters'],
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
  },
  endDate: {
    type: Date,
    default: null,
  },
  category: {
    type: String,
    enum: {
      values: ['academic', 'exam', 'holiday', 'deadline', 'event'],
      message: 'Category must be academic, exam, holiday, deadline, or event',
    },
    default: 'academic',
  },
  location: {
    type: String,
    trim: true,
    maxlength: [80, 'Location cannot exceed 80 characters'],
    default: '',
  },
  description: {
    type: String,
    trim: true,
    maxlength: [400, 'Description cannot exceed 400 characters'],
    default: '',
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

calendarItemSchema.index({ date: 1, category: 1 });

module.exports = mongoose.model('CalendarItem', calendarItemSchema);

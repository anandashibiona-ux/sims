/**
 * Mongoose model storing semester exam results and grades per student.
 * Managed and bulk-imported by Admin and viewed by students in campusController.js.
 */
const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Student reference is required'],
  },
  semester: {
    type: Number,
    required: [true, 'Semester is required'],
    min: [1, 'Semester must be between 1 and 12'],
    max: [12, 'Semester must be between 1 and 12'],
    validate: {
      validator: Number.isInteger,
      message: 'Semester must be a whole number',
    },
  },
  examSession: {
    type: String,
    trim: true,
    maxlength: [40, 'Exam session cannot exceed 40 characters'],
    default: 'Regular 2026',
  },
  courseCode: {
    type: String,
    required: [true, 'Course code is required'],
    trim: true,
    uppercase: true,
    minlength: [2, 'Course code must be at least 2 characters'],
    maxlength: [20, 'Course code cannot exceed 20 characters'],
  },
  subject: {
    type: String,
    required: [true, 'Subject name is required'],
    trim: true,
    minlength: [2, 'Subject name must be at least 2 characters'],
    maxlength: [100, 'Subject name cannot exceed 100 characters'],
  },
  credits: {
    type: Number,
    min: [0.5, 'Credits must be at least 0.5'],
    max: [12, 'Credits cannot exceed 12'],
    default: 4,
  },
  marks: {
    type: Number,
    required: [true, 'Marks are required'],
    min: [0, 'Marks cannot be negative'],
    max: [1000, 'Marks cannot exceed 1000'],
  },
  maxMarks: {
    type: Number,
    min: [1, 'Maximum marks must be at least 1'],
    max: [1000, 'Maximum marks cannot exceed 1000'],
    default: 100,
  },
  grade: {
    type: String,
    enum: ['O', 'A+', 'A', 'B+', 'B', 'C', 'P', 'F'],
    required: true,
  },
  status: {
    type: String,
    enum: ['pass', 'fail'],
    required: true,
  },
  publishedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

resultSchema.index({ student: 1, semester: 1, createdAt: -1 });
resultSchema.index({ semester: 1 });

module.exports = mongoose.model('Result', resultSchema);

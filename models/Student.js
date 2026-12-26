/**
 * Mongoose Student profile model linked 1-to-1 with a User account.
 * Stores academic metadata (registrationNo, department, year, phone, address).
 */
const mongoose = require('mongoose');

const REG_NO_REGEX = /^[A-Za-z0-9/-]{3,30}$/;
const PHONE_REGEX = /^\+?\d{7,15}$/;

const studentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Linked user account is required'],
    unique: true,
  },
  registrationNo: {
    type: String,
    required: [true, 'Registration number is required'],
    unique: true,
    trim: true,
    uppercase: true,
    minlength: [3, 'Registration number must be at least 3 characters'],
    maxlength: [30, 'Registration number cannot exceed 30 characters'],
    match: [
      REG_NO_REGEX,
      'Registration number may only contain letters, digits, - and /',
    ],
  },
  department: {
    type: String,
    required: [true, 'Department is required'],
    trim: true,
    minlength: [2, 'Department must be at least 2 characters'],
    maxlength: [100, 'Department cannot exceed 100 characters'],
  },
  year: {
    type: Number,
    required: [true, 'Academic year is required'],
    min: [1, 'Academic year must be between 1 and 6'],
    max: [6, 'Academic year must be between 1 and 6'],
    validate: {
      validator: Number.isInteger,
      message: 'Academic year must be an integer between 1 and 6',
    },
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    match: [
      PHONE_REGEX,
      'Phone number must be 7 to 15 digits with an optional leading +',
    ],
  },
  address: {
    type: String,
    trim: true,
    maxlength: [300, 'Address cannot exceed 300 characters'],
    default: '',
  },
  hasPhoto: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

studentSchema.index({ department: 1, year: 1, createdAt: -1 });
studentSchema.index({ year: 1, createdAt: -1 });
studentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Student', studentSchema);

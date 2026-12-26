/**
 * Mongoose model for student fee invoices, payment submissions, and receipts.
 * Managed by Admin and submitted for verification by students via campusController.
 */
const mongoose = require('mongoose');

const feeRecordSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Student reference is required'],
  },
  term: {
    type: String,
    required: [true, 'Academic term is required'],
    trim: true,
    minlength: [2, 'Term must be at least 2 characters'],
    maxlength: [60, 'Term cannot exceed 60 characters'],
  },
  category: {
    type: String,
    enum: {
      values: ['Tuition', 'Hostel', 'Examination', 'Lab & Library', 'Events / Misc'],
      message: 'Please select a valid fee category',
    },
    default: 'Tuition',
  },
  title: {
    type: String,
    required: [true, 'Fee title is required'],
    trim: true,
    minlength: [2, 'Title must be at least 2 characters'],
    maxlength: [100, 'Title cannot exceed 100 characters'],
  },
  amount: {
    type: Number,
    required: [true, 'Fee amount is required'],
    min: [1, 'Amount must be at least 1'],
    max: [10000000, 'Amount exceeds maximum allowed'],
  },
  dueDate: {
    type: Date,
    required: [true, 'Due date is required'],
  },
  status: {
    type: String,
    enum: ['pending', 'submitted', 'paid', 'overdue'],
    default: 'pending',
  },
  paymentMode: {
    type: String,
    trim: true,
    maxlength: [40, 'Payment mode cannot exceed 40 characters'],
    default: '',
  },
  paymentRef: {
    type: String,
    trim: true,
    maxlength: [80, 'Payment reference cannot exceed 80 characters'],
    default: '',
  },
  receiptNo: {
    type: String,
    trim: true,
    maxlength: [40, 'Receipt number cannot exceed 40 characters'],
    default: '',
  },
  paidAt: {
    type: Date,
    default: null,
  },
  adminNote: {
    type: String,
    trim: true,
    maxlength: [250, 'Admin note cannot exceed 250 characters'],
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

feeRecordSchema.index({ student: 1, dueDate: -1 });
feeRecordSchema.index({ status: 1, dueDate: -1 });

module.exports = mongoose.model('FeeRecord', feeRecordSchema);

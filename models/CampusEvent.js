/**
 * Mongoose model for campus events and embedded student registration rosters.
 * Managed by Admin; students register/cancel atomically via campusController.js.
 */
const mongoose = require('mongoose');

const registrationSubSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const campusEventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Event title is required'],
    trim: true,
    minlength: [3, 'Event title must be at least 3 characters'],
    maxlength: [120, 'Event title cannot exceed 120 characters'],
  },
  category: {
    type: String,
    enum: {
      values: ['Tech', 'Workshop', 'Career', 'Cultural', 'Sports', 'Seminar'],
      message: 'Please select a valid event category',
    },
    default: 'Tech',
  },
  eventDate: {
    type: Date,
    required: [true, 'Event date is required'],
  },
  timeSlot: {
    type: String,
    trim: true,
    maxlength: [40, 'Time slot cannot exceed 40 characters'],
    default: '10:00 AM',
  },
  venue: {
    type: String,
    required: [true, 'Venue is required'],
    trim: true,
    minlength: [2, 'Venue must be at least 2 characters'],
    maxlength: [100, 'Venue cannot exceed 100 characters'],
  },
  organizer: {
    type: String,
    trim: true,
    maxlength: [80, 'Organizer cannot exceed 80 characters'],
    default: 'SIMS Campus Committee',
  },
  description: {
    type: String,
    trim: true,
    maxlength: [600, 'Description cannot exceed 600 characters'],
    default: '',
  },
  maxSeats: {
    type: Number,
    min: [1, 'Max seats must be at least 1'],
    max: [5000, 'Max seats cannot exceed 5000'],
    default: 100,
    validate: {
      validator: Number.isInteger,
      message: 'Max seats must be a whole number',
    },
  },
  isOpen: {
    type: Boolean,
    default: true,
  },
  registrations: {
    type: [registrationSubSchema],
    default: [],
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

campusEventSchema.index({ eventDate: 1, isOpen: 1 });
campusEventSchema.index({ 'registrations.student': 1 });

module.exports = mongoose.model('CampusEvent', campusEventSchema);

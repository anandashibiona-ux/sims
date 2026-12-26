/**
 * Mongoose model storing the Partner Showcase marquee configuration for students.
 * Read by student dashboard and updated via Admin Partner Showcase controller.
 */
const mongoose = require('mongoose');

const showcaseItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Partner name is required'],
      trim: true,
      minlength: [1, 'Partner name is required'],
      maxlength: [40, 'Partner name cannot exceed 40 characters'],
    },
    category: {
      type: String,
      trim: true,
      maxlength: [32, 'Category cannot exceed 32 characters'],
      default: '',
    },
    accent: {
      type: String,
      enum: ['teal', 'coral', 'sun', 'sky', 'violet', 'lime', 'slate'],
      default: 'teal',
    },
  },
  { _id: false }
);

const showcaseConfigSchema = new mongoose.Schema({
  key: {
    type: String,
    unique: true,
    default: 'student_marquee',
  },
  enabled: {
    type: Boolean,
    default: true,
  },
  heading: {
    type: String,
    trim: true,
    maxlength: [100, 'Heading cannot exceed 100 characters'],
    default: 'Campus Hiring & Partner Network',
  },
  subheading: {
    type: String,
    trim: true,
    maxlength: [160, 'Subheading cannot exceed 160 characters'],
    default: 'Leading recruiters and technology partners hiring across SIMS campus drives',
  },
  speedSec: {
    type: Number,
    min: [14, 'Scroll cycle must be between 14 and 60 seconds'],
    max: [60, 'Scroll cycle must be between 14 and 60 seconds'],
    default: 28,
  },
  items: {
    type: [showcaseItemSchema],
    default: [],
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('ShowcaseConfig', showcaseConfigSchema);

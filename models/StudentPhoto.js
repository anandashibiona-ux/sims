/**
 * Mongoose model storing student profile portrait buffers directly in MongoDB.
 * Linked 1-to-1 with Student; read/updated by controllers/fileController.js.
 */
const mongoose = require('mongoose');

const studentPhotoSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Linked student profile is required'],
    unique: true,
  },
  data: {
    type: Buffer,
    required: [true, 'Photo binary data is required'],
  },
  contentType: {
    type: String,
    required: [true, 'Photo MIME type is required'],
    enum: ['image/jpeg', 'image/png', 'image/webp'],
  },
  size: {
    type: Number,
    required: [true, 'Photo byte size is required'],
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('StudentPhoto', studentPhotoSchema);

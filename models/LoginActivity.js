/**
 * Mongoose audit log storing sign-in attempts (success/failed) with IP address.
 * Written by authController.login and queried by auth/admin activity controllers.
 */
const mongoose = require('mongoose');

const loginActivitySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false,
    default: null,
  },
  email: {
    type: String,
    required: [true, 'Attempted email is required'],
    lowercase: true,
    trim: true,
    maxlength: [254, 'Email cannot exceed 254 characters'],
  },
  loginTime: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    required: true,
    enum: ['success', 'failed'],
  },
  ipAddress: {
    type: String,
    trim: true,
    default: 'unknown',
  },
});

loginActivitySchema.index({ email: 1, loginTime: -1 });
loginActivitySchema.index({ user: 1, loginTime: -1 });
loginActivitySchema.index({ status: 1, loginTime: -1 });
loginActivitySchema.index({ loginTime: -1 });

module.exports = mongoose.model('LoginActivity', loginActivitySchema);

/**
 * Mongoose User model storing account credentials, role, portrait binary, and cover ref.
 * Enforces bcrypt password hashing (>= 10 rounds) via pre-save hook; used across auth/RBAC.
 */
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_HASH_REGEX = /^\$2[aby]\$\d{2}\$.{53}$/;

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: [254, 'Email cannot exceed 254 characters'],
    match: [EMAIL_REGEX, 'Please provide a valid email address'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false,
  },
  role: {
    type: String,
    enum: {
      values: ['admin', 'faculty', 'student'],
      message: 'Role must be admin, faculty, or student',
    },
    default: 'student',
    lowercase: true,
    trim: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  hasPhoto: {
    type: Boolean,
    default: false,
  },
  photoData: {
    type: Buffer,
    select: false,
  },
  photoContentType: {
    type: String,
    enum: ['image/jpeg', 'image/png', 'image/webp', null],
    default: null,
  },
  photoUpdatedAt: {
    type: Date,
    default: null,
  },
  coverImage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CampusImage',
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Hash password before saving only when modified and not already a bcrypt hash
userSchema.pre('save', async function hashPasswordOnSave() {
  if (!this.isModified('password')) {
    return;
  }

  // Prevent accidental double-hashing if an existing bcrypt hash is assigned
  if (BCRYPT_HASH_REGEX.test(this.password)) {
    return;
  }

  const parsedRounds = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS, 10);
  const saltRounds =
    Number.isInteger(parsedRounds) && parsedRounds >= 10 && parsedRounds <= 14
      ? parsedRounds
      : 10;

  const salt = await bcrypt.genSalt(saltRounds);
  this.password = await bcrypt.hash(this.password, salt);
});

/**
 * Compare a candidate plaintext password with the stored bcrypt hash.
 */
userSchema.methods.comparePassword = function comparePassword(
  candidatePassword
) {
  if (typeof candidatePassword !== 'string' || !this.password) {
    return Promise.resolve(false);
  }
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.index({ role: 1, isActive: 1, createdAt: -1 });
userSchema.index({ isActive: 1, createdAt: -1 });

module.exports = mongoose.model('User', userSchema);

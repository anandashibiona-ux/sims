/**
 * Shared validation regexes, field validators, pagination parser,
 * image magic-byte check, and transactional student creation helpers.
 * Used across auth, student, admin, file, showcase, and campus controllers.
 */
const mongoose = require('mongoose');
const User = require('../models/User');
const Student = require('../models/Student');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REG_NO_REGEX = /^[A-Za-z0-9/-]{3,30}$/;
const PHONE_REGEX = /^\+?\d{7,15}$/;
const PASSWORD_LETTER_REGEX = /[A-Za-z]/;
const PASSWORD_DIGIT_REGEX = /\d/;

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Verify that an uploaded image buffer's header bytes match JPEG, PNG, or WebP.
 */
function hasValidImageMagicBytes(buffer, bytesRead, mimetype) {
  if (!buffer || bytesRead < 3) return false;
  if (mimetype === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === 'image/png') {
    return (
      bytesRead >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimetype === 'image/webp') {
    return (
      bytesRead >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }
  return false;
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validateStringField(value, fieldLabel, min, max) {
  if (typeof value !== 'string') return { error: `${fieldLabel} must be a string` };
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    return {
      error:
        min === 0
          ? `${fieldLabel} cannot exceed ${max} characters`
          : `${fieldLabel} must be between ${min} and ${max} characters`,
    };
  }
  return { value: trimmed };
}

function validateName(value) {
  return validateStringField(value, 'Full name', 2, 100);
}

function validateEmail(value) {
  if (typeof value !== 'string') return { error: 'Email must be a string' };
  const normalized = value.trim().toLowerCase();
  if (!normalized || normalized.length > 254 || !EMAIL_REGEX.test(normalized)) {
    return { error: 'Please provide a valid email address (max 254 characters)' };
  }
  return { value: normalized };
}

function validatePassword(value, label = 'Password') {
  if (typeof value !== 'string') return { error: `${label} must be a string` };
  if (value.length < 8 || value.length > 72) {
    return { error: `${label} must be between 8 and 72 characters` };
  }
  if (!PASSWORD_LETTER_REGEX.test(value) || !PASSWORD_DIGIT_REGEX.test(value)) {
    return { error: `${label} must include at least one letter and one number` };
  }
  return { value };
}

function validateRegistrationNo(value) {
  if (typeof value !== 'string') return { error: 'Registration number must be a string' };
  const normalized = value.trim().toUpperCase();
  if (!REG_NO_REGEX.test(normalized)) {
    return { error: 'Registration number must be 3 to 30 characters (letters, digits, -, /)' };
  }
  return { value: normalized };
}

function validateDepartment(value) {
  const res = validateStringField(value, 'Department', 2, 100);
  if (res.error) return res;
  if (res.value.includes('@') || EMAIL_REGEX.test(res.value)) {
    return { error: 'Please enter a department name, not an email address' };
  }
  if (!/[A-Za-z]/.test(res.value)) {
    return { error: 'Department must contain letters (for example: Computer Science)' };
  }
  return res;
}

function validateYear(value) {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 6) {
    return { value };
  }
  if (typeof value === 'string' && /^[1-6]$/.test(value.trim())) {
    return { value: Number.parseInt(value.trim(), 10) };
  }
  return { error: 'Academic year must be an integer between 1 and 6' };
}

function validatePhone(value) {
  if (typeof value !== 'string') return { error: 'Phone number must be a string' };
  const trimmed = value.trim();
  if (!PHONE_REGEX.test(trimmed)) {
    return { error: 'Phone number must contain 7 to 15 digits with an optional leading +' };
  }
  return { value: trimmed };
}

function validateAddress(value) {
  return validateStringField(value, 'Address', 0, 300);
}

function parsePagination(query, defaultLimit = 10, maxLimit = 100, errors = {}) {
  let page = 1;
  let limit = defaultLimit;

  if (query.page !== undefined && query.page !== '') {
    if (typeof query.page !== 'string' || !/^\d+$/.test(query.page.trim())) {
      errors.page = 'Page must be a positive integer';
    } else {
      page = Number.parseInt(query.page.trim(), 10);
      if (page < 1) errors.page = 'Page must be at least 1';
    }
  }

  if (query.limit !== undefined && query.limit !== '') {
    if (typeof query.limit !== 'string' || !/^\d+$/.test(query.limit.trim())) {
      errors.limit = 'Limit must be a positive integer';
    } else {
      const parsed = Number.parseInt(query.limit.trim(), 10);
      if (parsed < 1) errors.limit = 'Limit must be at least 1';
      else limit = Math.min(parsed, maxLimit);
    }
  }

  return { page, limit };
}

function isTransactionUnsupportedError(err) {
  if (!err) return false;
  const msg = err.message || '';
  return (
    err.code === 20 ||
    /Transaction numbers are only allowed on a replica set/i.test(msg) ||
    /does not support transactions/i.test(msg)
  );
}

/**
 * Execute an atomic transaction when supported, falling back on standalone MongoDB nodes.
 */
async function runWithTransactionFallback(txFn, fallbackFn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await txFn(session);
    });
    return result;
  } catch (err) {
    if (!isTransactionUnsupportedError(err)) throw err;
    return fallbackFn();
  } finally {
    await session.endSession();
  }
}

/**
 * Validate student creation payloads for both public self-registration and admin enrollment.
 */
function validateStudentCreatePayload(body, { requireConfirm = false, rejectPrivilegedFields = false } = {}) {
  if (!isPlainObject(body)) {
    return { errors: { body: 'Invalid request body' }, clean: null };
  }

  const allowedFields = new Set([
    'name',
    'email',
    'registrationNo',
    'department',
    'year',
    'phone',
    'address',
    'password',
    ...(requireConfirm ? ['confirmPassword'] : []),
  ]);

  const errors = {};
  if (rejectPrivilegedFields) {
    if (Object.prototype.hasOwnProperty.call(body, 'role')) {
      errors.role = 'Role cannot be specified during self-registration';
    }
    if (Object.prototype.hasOwnProperty.call(body, 'isActive')) {
      errors.isActive = 'Account status cannot be specified during registration';
    }
  }

  for (const key of Object.keys(body)) {
    if (!allowedFields.has(key) && (!rejectPrivilegedFields || (key !== 'role' && key !== 'isActive'))) {
      errors[key] = `Unexpected field: ${key}`;
    }
  }

  const clean = { address: '' };
  const checks = [
    ['name', validateName(body.name)],
    ['email', validateEmail(body.email)],
    ['registrationNo', validateRegistrationNo(body.registrationNo)],
    ['department', validateDepartment(body.department)],
    ['year', validateYear(body.year)],
    ['phone', validatePhone(body.phone)],
    ['password', validatePassword(body.password)],
  ];

  for (const [key, res] of checks) {
    if (res.error) errors[key] = res.error;
    else clean[key] = res.value;
  }

  if (body.address !== undefined) {
    const addr = validateAddress(body.address);
    if (addr.error) errors.address = addr.error;
    else clean.address = addr.value;
  }

  if (requireConfirm) {
    if (typeof body.confirmPassword !== 'string') {
      errors.confirmPassword = 'Confirm password must be a string';
    } else if (typeof body.password === 'string' && body.confirmPassword !== body.password) {
      errors.confirmPassword = 'Passwords do not match';
    }
  }

  return Object.keys(errors).length > 0 ? { errors, clean: null } : { errors: null, clean };
}

/**
 * Check email and registration number uniqueness in parallel, then atomically create User + Student.
 */
async function createStudentAccount(clean) {
  const [existingUser, existingStudent] = await Promise.all([
    User.findOne({ email: clean.email }).select('_id').lean(),
    Student.findOne({ registrationNo: clean.registrationNo }).select('_id').lean(),
  ]);

  if (existingUser) {
    const err = new Error('Email is already registered');
    err.statusCode = 409;
    err.errors = { email: 'Email is already registered' };
    throw err;
  }

  if (existingStudent) {
    const err = new Error('Registration number is already registered');
    err.statusCode = 409;
    err.errors = { registrationNo: 'Registration number is already registered' };
    throw err;
  }

  const userData = {
    name: clean.name,
    email: clean.email,
    password: clean.password,
    role: 'student',
    isActive: true,
  };
  const studentData = {
    registrationNo: clean.registrationNo,
    department: clean.department,
    year: clean.year,
    phone: clean.phone,
    address: clean.address,
  };

  return runWithTransactionFallback(
    async (session) => {
      const [userDoc] = await User.create([userData], { session });
      const [studentDoc] = await Student.create([{ ...studentData, user: userDoc._id }], { session });
      invalidateAdminStatsCache();
      return { userDoc, studentDoc };
    },
    async () => {
      const userDoc = await User.create(userData);
      try {
        const studentDoc = await Student.create({ ...studentData, user: userDoc._id });
        invalidateAdminStatsCache();
        return { userDoc, studentDoc };
      } catch (studentErr) {
        await User.findByIdAndDelete(userDoc._id).catch(() => {});
        throw studentErr;
      }
    }
  );
}

// 30-second in-memory cache for aggregate admin summary counts only.
// Never cache authentication checks, roles, permissions, or personal user/student data.
const ADMIN_STATS_CACHE_TTL_MS = 30 * 1000;
let adminStatsCache = { data: null, expiresAt: 0 };

function getCachedAdminStats() {
  if (adminStatsCache.data && Date.now() < adminStatsCache.expiresAt) {
    return adminStatsCache.data;
  }
  return null;
}

function setCachedAdminStats(data) {
  adminStatsCache = {
    data,
    expiresAt: Date.now() + ADMIN_STATS_CACHE_TTL_MS,
  };
}

function invalidateAdminStatsCache() {
  adminStatsCache = { data: null, expiresAt: 0 };
}

module.exports = {
  EMAIL_REGEX,
  isPlainObject,
  hasValidImageMagicBytes,
  escapeRegex,
  validateStringField,
  validateName,
  validateEmail,
  validatePassword,
  validateRegistrationNo,
  validateDepartment,
  validateYear,
  validatePhone,
  validateAddress,
  parsePagination,
  runWithTransactionFallback,
  validateStudentCreatePayload,
  createStudentAccount,
  getCachedAdminStats,
  setCachedAdminStats,
  invalidateAdminStatsCache,
};

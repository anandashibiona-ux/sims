/**
 * Handles core account authentication lifecycle: student registration,
 * password verification + JWT login, session profile (/me), logout,
 * profile display name, password updates, and user sign-in history.
 */
const bcrypt = require('bcrypt');
const User = require('../models/User');
const Student = require('../models/Student');
const LoginActivity = require('../models/LoginActivity');
const Mentor = require('../models/Mentor');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');
const { resolveActiveCoverId } = require('./showcaseController');
const {
  isPlainObject,
  validateName,
  validateEmail,
  validatePassword,
  validateStudentCreatePayload,
  createStudentAccount,
  invalidateAdminStatsCache,
} = require('../utils/helpers');

// Precomputed valid bcrypt hash used to equalize login timing when user is not found
const DUMMY_PASSWORD_HASH =
  '$2b$10$0Es2.EwyWctwlNuEikEicOXLQYoLmzr.2Q8VA.MONqUGtJaRVGu42';

const CHANGE_PW_ALLOWED = new Set(['currentPassword', 'newPassword', 'confirmPassword']);

function getRedirectPath(role) {
  if (role === 'admin') return '/admin.html';
  if (role === 'faculty') return '/faculty.html';
  return '/dashboard.html';
}

function formatAuthUser(userDoc, activeCoverId = undefined) {
  return {
    id: userDoc._id,
    name: userDoc.name,
    email: userDoc.email,
    role: userDoc.role,
    isActive: userDoc.isActive,
    hasPhoto: Boolean(userDoc.hasPhoto),
    photoUpdatedAt: userDoc.photoUpdatedAt || null,
    coverImageId: activeCoverId !== undefined ? activeCoverId : (userDoc.coverImage || null),
    createdAt: userDoc.createdAt,
  };
}

/**
 * POST /api/auth/register
 * Public student self-registration.
 */
const register = asyncHandler(async (req, res) => {
  const { errors, clean } = validateStudentCreatePayload(req.body, {
    requireConfirm: true,
    rejectPrivilegedFields: true,
  });
  if (errors) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const { userDoc, studentDoc } = await createStudentAccount(clean);

  return res.status(201).json({
    success: true,
    message: 'Student account registered successfully',
    data: {
      user: {
        id: userDoc._id,
        name: userDoc.name,
        email: userDoc.email,
        role: userDoc.role,
        isActive: userDoc.isActive,
        createdAt: userDoc.createdAt,
      },
      student: {
        id: studentDoc._id,
        registrationNo: studentDoc.registrationNo,
        department: studentDoc.department,
        year: studentDoc.year,
        phone: studentDoc.phone,
        address: studentDoc.address,
        hasPhoto: Boolean(studentDoc.hasPhoto),
        createdAt: studentDoc.createdAt,
      },
    },
  });
});

/**
 * POST /api/auth/login
 * Authenticate user, log LoginActivity, and return signed HS256 JWT.
 */
const login = asyncHandler(async (req, res) => {
  const body = req.body;
  if (!isPlainObject(body)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: { body: 'Invalid request body' },
    });
  }

  const errors = {};
  const emailCheck = validateEmail(body.email);
  if (emailCheck.error) errors.email = 'Please provide a valid email address';

  const password = body.password;
  if (typeof password !== 'string' || password.length === 0 || password.length > 72) {
    errors.password = 'Password is required';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const email = emailCheck.value;
  const ipAddress = req.ip || req.socket?.remoteAddress || 'unknown';
  const user = await User.findOne({ email }).select('+password');

  let passwordMatches = false;
  if (!user) {
    // Run dummy compare so unknown-email requests take comparable time to wrong-password requests
    await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
  } else {
    passwordMatches = await user.comparePassword(password);
  }

  if (!user || !passwordMatches) {
    await LoginActivity.create({
      user: user ? user._id : null,
      email,
      status: 'failed',
      ipAddress,
    });
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  if (!user.isActive) {
    await LoginActivity.create({ user: user._id, email, status: 'failed', ipAddress });
    return res.status(403).json({ success: false, message: 'Account is deactivated' });
  }

  await LoginActivity.create({ user: user._id, email, status: 'success', ipAddress });

  return res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      token: generateToken(user._id, user.role),
      redirectTo: getRedirectPath(user.role),
      user: formatAuthUser(user),
    },
  });
});

/**
 * GET /api/auth/me
 * Return authenticated user info (plus student profile if role is student).
 */
const getMe = asyncHandler(async (req, res) => {
  const [activeCoverId, student] = await Promise.all([
    resolveActiveCoverId(req.user.coverImage),
    req.user.role === 'student' ? Student.findOne({ user: req.user._id }).lean() : null,
  ]);

  let studentData = null;
  if (student) {
    studentData = {
      id: student._id,
      registrationNo: student.registrationNo,
      department: student.department,
      year: student.year,
      phone: student.phone,
      address: student.address || '',
      hasPhoto: Boolean(student.hasPhoto),
      coverImageId: activeCoverId,
      createdAt: student.createdAt,
    };
  }

  return res.status(200).json({
    success: true,
    message: 'User profile fetched successfully',
    data: {
      user: formatAuthUser(req.user, activeCoverId),
      student: studentData,
    },
  });
});

/**
 * POST /api/auth/logout
 * Stateless JWT logout endpoint; client discards token.
 */
function logout(req, res) {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
    data: null,
  });
}

/**
 * PUT /api/auth/change-password
 * Any logged-in user changes their own password via user.save() so pre-save bcrypt hook runs.
 */
const changePassword = asyncHandler(async (req, res) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: { body: 'Invalid request body' },
    });
  }

  const errors = {};
  for (const key of Object.keys(req.body)) {
    if (!CHANGE_PW_ALLOWED.has(key)) errors[key] = `Unexpected field: ${key}`;
  }

  const { currentPassword, newPassword, confirmPassword } = req.body;
  if (
    typeof currentPassword !== 'string' ||
    currentPassword.length === 0 ||
    currentPassword.length > 72
  ) {
    errors.currentPassword = 'Current password is required';
  }

  const pwCheck = validatePassword(newPassword);
  if (pwCheck.error) errors.newPassword = pwCheck.error;

  if (typeof confirmPassword !== 'string') {
    errors.confirmPassword = 'Confirm password must be a string';
  } else if (typeof newPassword === 'string' && confirmPassword !== newPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    return res.status(401).json({ success: false, message: 'User account not found.' });
  }

  if (!(await user.comparePassword(currentPassword))) {
    return res.status(400).json({
      success: false,
      message: 'Current password is incorrect',
      errors: { currentPassword: 'Current password is incorrect' },
    });
  }

  if (await user.comparePassword(newPassword)) {
    return res.status(400).json({
      success: false,
      message: 'New password must be different from your current password',
      errors: { newPassword: 'New password cannot reuse your current password' },
    });
  }

  user.password = newPassword;
  await user.save();

  return res.status(200).json({
    success: true,
    message: 'Password changed successfully. Please sign in again.',
    data: null,
  });
});

/**
 * GET /api/auth/activity
 * Return only the authenticated user's last 10 LoginActivity records.
 */
const getMyActivity = asyncHandler(async (req, res) => {
  const records = await LoginActivity.find({ user: req.user._id })
    .sort({ loginTime: -1 })
    .limit(10)
    .select('loginTime status ipAddress')
    .lean();

  return res.status(200).json({
    success: true,
    message: 'Login activity fetched successfully',
    data: {
      items: records.map((r) => ({
        id: r._id,
        loginTime: r.loginTime,
        status: r.status,
        ipAddress: r.ipAddress,
      })),
    },
  });
});

/**
 * PUT /api/auth/profile
 * Allow any authenticated user (student, faculty, or admin) to update their display name.
 */
const updateMyProfile = asyncHandler(async (req, res) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: { body: 'Invalid request body' },
    });
  }

  const errors = {};
  for (const key of Object.keys(req.body)) {
    if (key !== 'name') errors[key] = `Unexpected field: ${key}`;
  }
  const nameCheck = validateName(req.body.name);
  if (nameCheck.error) errors.name = nameCheck.error;

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { name: nameCheck.value } },
    { new: true, runValidators: true }
  )
    .select('-password')
    .lean();

  if (!updated) {
    return res.status(404).json({ success: false, message: 'User account not found.' });
  }

  if (updated.role === 'faculty') {
    await Mentor.updateMany({ user: updated._id }, { $set: { name: updated.name } });
  }
  invalidateAdminStatsCache();

  const activeCoverId = await resolveActiveCoverId(updated.coverImage);

  return res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      user: formatAuthUser(updated, activeCoverId),
    },
  });
});

module.exports = {
  register,
  login,
  getMe,
  logout,
  updateMyProfile,
  changePassword,
  getMyActivity,
};

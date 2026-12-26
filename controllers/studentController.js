/**
 * Handles student profile inspection/updates and Admin/Faculty student directory
 * queries, updates, and transactional deletion (models/Student.js + User.js).
 */
const mongoose = require('mongoose');
const Student = require('../models/Student');
const StudentPhoto = require('../models/StudentPhoto');
const User = require('../models/User');
const { cleanupStudentCampusData } = require('./campusController');
const { resolveActiveCoverId } = require('./showcaseController');
const asyncHandler = require('../utils/asyncHandler');
const {
  isPlainObject,
  escapeRegex,
  validateName,
  validateRegistrationNo,
  validateDepartment,
  validateYear,
  validatePhone,
  validateAddress,
  parsePagination,
  runWithTransactionFallback,
  invalidateAdminStatsCache,
} = require('../utils/helpers');

const SELF_UPDATE_ALLOWED = new Set(['name', 'phone', 'address']);
const ADMIN_UPDATE_VALIDATORS = {
  name: validateName,
  registrationNo: validateRegistrationNo,
  department: validateDepartment,
  year: validateYear,
  phone: validatePhone,
  address: validateAddress,
};

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  '-createdAt': { createdAt: -1 },
  oldest: { createdAt: 1 },
  createdAt: { createdAt: 1 },
  name: { 'userDoc.name': 1 },
  name_asc: { 'userDoc.name': 1 },
  '-name': { 'userDoc.name': -1 },
  name_desc: { 'userDoc.name': -1 },
  registrationNo: { registrationNo: 1 },
  reg_asc: { registrationNo: 1 },
  '-registrationNo': { registrationNo: -1 },
  reg_desc: { registrationNo: -1 },
  year: { year: 1 },
  year_asc: { year: 1 },
  '-year': { year: -1 },
  year_desc: { year: -1 },
};

function formatStudentResponse(studentDoc, userDoc, viewerRole, activeCoverId = undefined) {
  const result = {
    id: studentDoc._id,
    userId: userDoc._id,
    name: userDoc.name,
    email: userDoc.email,
    role: userDoc.role,
    isActive: userDoc.isActive,
    registrationNo: studentDoc.registrationNo,
    department: studentDoc.department,
    year: studentDoc.year,
    phone: studentDoc.phone,
    hasPhoto: Boolean(studentDoc.hasPhoto),
    coverImageId: activeCoverId !== undefined ? activeCoverId : (userDoc.coverImage || null),
    createdAt: studentDoc.createdAt,
  };
  if (viewerRole !== 'faculty') {
    result.address = studentDoc.address || '';
  }
  return result;
}

/**
 * Validate query filters and build the MongoDB aggregation pipeline for student lists/exports.
 */
function buildStudentQueryPipeline(query, viewerRole, includePagination = true) {
  const errors = {};

  let search = '';
  if (query.search !== undefined) {
    if (typeof query.search !== 'string') errors.search = 'Search query must be a string';
    else {
      search = query.search.trim();
      if (search.length > 100) errors.search = 'Search query cannot exceed 100 characters';
    }
  }

  let department = '';
  if (query.department !== undefined) {
    if (typeof query.department !== 'string') errors.department = 'Department filter must be a string';
    else {
      department = query.department.trim();
      if (department.length > 100) errors.department = 'Department filter cannot exceed 100 characters';
    }
  }

  let year = null;
  if (query.year !== undefined && query.year !== '') {
    if (typeof query.year !== 'string' || !/^[1-6]$/.test(query.year.trim())) {
      errors.year = 'Year filter must be an integer between 1 and 6';
    } else {
      year = Number.parseInt(query.year.trim(), 10);
    }
  }

  let isActive = null;
  if (query.isActive !== undefined && query.isActive !== '') {
    if (typeof query.isActive !== 'string') {
      errors.isActive = 'isActive filter must be true or false';
    } else {
      const s = query.isActive.trim().toLowerCase();
      if (s === 'true') isActive = true;
      else if (s === 'false') isActive = false;
      else errors.isActive = 'isActive filter must be true or false';
    }
  }

  let sortStage = SORT_OPTIONS.newest;
  if (query.sort !== undefined && query.sort !== '') {
    if (typeof query.sort !== 'string' || !SORT_OPTIONS[query.sort.trim()]) {
      errors.sort = 'Invalid sort option';
    } else {
      sortStage = SORT_OPTIONS[query.sort.trim()];
    }
  }

  const { page, limit } = includePagination
    ? parsePagination(query, 10, 100, errors)
    : { page: 1, limit: 10 };

  if (Object.keys(errors).length > 0) {
    return { errors, pipeline: null, page, limit };
  }

  // Move Student-only filters ahead of $lookup so Student indexes shrink join volume,
  // and filter userDoc.role === 'student' before $facet so promoted faculty never skew totals or page sizes.
  const pipeline = [];
  const preLookupMatch = {};
  if (department) preLookupMatch.department = new RegExp(escapeRegex(department), 'i');
  if (year !== null) preLookupMatch.year = year;
  if (Object.keys(preLookupMatch).length > 0) {
    pipeline.push({ $match: preLookupMatch });
  }

  const userLookupMatch = { role: 'student' };
  if (isActive !== null) userLookupMatch.isActive = isActive;

  pipeline.push(
    {
      $lookup: {
        from: 'users',
        localField: 'user',
        foreignField: '_id',
        pipeline: [
          { $match: userLookupMatch },
          { $project: { name: 1, email: 1, role: 1, isActive: 1 } },
        ],
        as: 'userDoc',
      },
    },
    { $unwind: '$userDoc' }
  );

  if (search) {
    const escaped = new RegExp(escapeRegex(search), 'i');
    pipeline.push({
      $match: {
        $or: [
          { 'userDoc.name': escaped },
          { 'userDoc.email': escaped },
          { registrationNo: escaped },
        ],
      },
    });
  }

  const projectStage = {
    _id: 0,
    id: '$_id',
    userId: '$userDoc._id',
    name: '$userDoc.name',
    email: '$userDoc.email',
    role: '$userDoc.role',
    isActive: '$userDoc.isActive',
    registrationNo: 1,
    department: 1,
    year: 1,
    phone: 1,
    hasPhoto: { $eq: ['$hasPhoto', true] },
    createdAt: 1,
  };
  if (viewerRole !== 'faculty') {
    projectStage.address = { $ifNull: ['$address', ''] };
  }

  pipeline.push({ $sort: sortStage });
  if (includePagination) {
    pipeline.push({
      $facet: {
        items: [{ $skip: (page - 1) * limit }, { $limit: limit }, { $project: projectStage }],
        totalCount: [{ $count: 'count' }],
      },
    });
  } else {
    pipeline.push({ $project: projectStage });
  }

  return { errors: null, pipeline, page, limit };
}

/**
 * GET /api/students/profile
 * Student views their own profile (coverImage read from single source of truth User.coverImage).
 */
const getOwnProfile = asyncHandler(async (req, res) => {
  const [student, activeCoverId] = await Promise.all([
    Student.findOne({ user: req.user._id }).lean(),
    resolveActiveCoverId(req.user.coverImage),
  ]);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student profile not found.' });
  }

  return res.status(200).json({
    success: true,
    message: 'Student profile fetched successfully',
    data: formatStudentResponse(student, req.user, req.user.role, activeCoverId),
  });
});

/**
 * PUT /api/students/profile
 * Student updates only name, phone, and address.
 */
const updateOwnProfile = asyncHandler(async (req, res) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: { body: 'Invalid request body' },
    });
  }

  const errors = {};
  const keys = Object.keys(req.body);
  for (const key of keys) {
    if (!SELF_UPDATE_ALLOWED.has(key)) {
      errors[key] = `Field '${key}' cannot be modified by students`;
    }
  }
  if (keys.length === 0) {
    errors.body = 'Provide at least one editable field (name, phone, address)';
  }

  const updates = {};
  for (const key of keys) {
    if (!SELF_UPDATE_ALLOWED.has(key)) continue;
    const check = ADMIN_UPDATE_VALIDATORS[key](req.body[key]);
    if (check.error) errors[key] = check.error;
    else updates[key] = check.value;
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const applyChanges = async (session) => {
    const userDoc = await User.findById(req.user._id).session(session || null);
    const studentDoc = await Student.findOne({ user: req.user._id }).session(session || null);
    if (!userDoc || !studentDoc) {
      const notFound = new Error('Student profile not found.');
      notFound.statusCode = 404;
      throw notFound;
    }

    if (updates.name !== undefined) userDoc.name = updates.name;
    if (updates.phone !== undefined) studentDoc.phone = updates.phone;
    if (updates.address !== undefined) studentDoc.address = updates.address;

    await userDoc.save({ session });
    await studentDoc.save({ session });
    return { userDoc, studentDoc };
  };

  const { userDoc, studentDoc } = await runWithTransactionFallback(
    (session) => applyChanges(session),
    () => applyChanges(null)
  );
  invalidateAdminStatsCache();

  return res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: formatStudentResponse(studentDoc, userDoc, userDoc.role),
  });
});

/**
 * GET /api/students
 * Admin and faculty list students with search, filter, sort, and pagination.
 */
const listStudents = asyncHandler(async (req, res) => {
  const { errors, pipeline, page, limit } = buildStudentQueryPipeline(req.query, req.user.role, true);
  if (errors) {
    return res.status(400).json({ success: false, message: 'Invalid query parameters', errors });
  }

  const result = await Student.aggregate(pipeline);
  const facet = result[0] || { items: [], totalCount: [] };
  const total = facet.totalCount[0] ? facet.totalCount[0].count : 0;

  return res.status(200).json({
    success: true,
    message: 'Students fetched successfully',
    data: { items: facet.items, page, limit, total },
  });
});

/**
 * GET /api/students/:id
 * Admin and faculty inspect a single student record (faculty response excludes address).
 */
const getStudentById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid student ID format.' });
  }

  const student = await Student.findById(id)
    .populate('user', 'name email role isActive createdAt')
    .lean();

  if (!student || !student.user || student.user.role !== 'student') {
    return res.status(404).json({ success: false, message: 'Student not found.' });
  }

  return res.status(200).json({
    success: true,
    message: 'Student fetched successfully',
    data: formatStudentResponse(student, student.user, req.user.role),
  });
});

/**
 * PUT /api/students/:id
 * Admin updates student details (name, registrationNo, department, year, phone, address).
 */
const updateStudentById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid student ID format.' });
  }
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: { body: 'Invalid request body' },
    });
  }

  const errors = {};
  const keys = Object.keys(req.body);
  for (const key of keys) {
    if (!ADMIN_UPDATE_VALIDATORS[key]) {
      errors[key] = `Field '${key}' cannot be modified via this endpoint`;
    }
  }
  if (keys.length === 0) errors.body = 'Provide at least one field to update';

  const updates = {};
  for (const key of keys) {
    const validator = ADMIN_UPDATE_VALIDATORS[key];
    if (!validator) continue;
    const check = validator(req.body[key]);
    if (check.error) errors[key] = check.error;
    else updates[key] = check.value;
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const applyUpdate = async (session) => {
    const studentDoc = await Student.findById(id).session(session || null);
    if (!studentDoc) {
      const notFound = new Error('Student not found.');
      notFound.statusCode = 404;
      throw notFound;
    }

    if (updates.registrationNo && updates.registrationNo !== studentDoc.registrationNo) {
      const duplicate = await Student.findOne({
        registrationNo: updates.registrationNo,
        _id: { $ne: studentDoc._id },
      })
        .select('_id')
        .lean()
        .session(session || null);
      if (duplicate) {
        const dupErr = new Error('Registration number is already registered');
        dupErr.statusCode = 409;
        dupErr.errors = { registrationNo: 'Registration number is already registered' };
        throw dupErr;
      }
    }

    const userDoc = await User.findById(studentDoc.user).session(session || null);
    if (!userDoc) {
      const notFound = new Error('Linked user account not found.');
      notFound.statusCode = 404;
      throw notFound;
    }

    if (updates.name !== undefined) userDoc.name = updates.name;
    for (const field of ['registrationNo', 'department', 'year', 'phone', 'address']) {
      if (updates[field] !== undefined) studentDoc[field] = updates[field];
    }

    await userDoc.save({ session });
    await studentDoc.save({ session });
    return { studentDoc, userDoc };
  };

  const { studentDoc, userDoc } = await runWithTransactionFallback(
    (session) => applyUpdate(session),
    () => applyUpdate(null)
  );
  invalidateAdminStatsCache();

  return res.status(200).json({
    success: true,
    message: 'Student updated successfully',
    data: formatStudentResponse(studentDoc, userDoc, req.user.role),
  });
});

/**
 * DELETE /api/students/:id
 * Admin deletes a student profile and linked user account atomically.
 */
const deleteStudentById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid student ID format.' });
  }

  const student = await Student.findById(id).select('_id user').lean();
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found.' });
  }

  if (student.user.toString() === req.user._id.toString()) {
    return res.status(400).json({ success: false, message: 'You cannot delete your own account.' });
  }

  const linkedUser = await User.findById(student.user).select('role').lean();
  if (linkedUser && linkedUser.role === 'admin') {
    return res.status(403).json({ success: false, message: 'Cannot delete an admin account.' });
  }

  const runDelete = async (session) => {
    await cleanupStudentCampusData(student._id, session);
    await StudentPhoto.deleteOne({ student: student._id }, { session });
    await Student.deleteOne({ _id: student._id }, { session });
    await User.deleteOne({ _id: student.user }, { session });
  };

  await runWithTransactionFallback(
    (session) => runDelete(session),
    () => runDelete(null)
  );
  invalidateAdminStatsCache();

  return res.status(200).json({
    success: true,
    message: 'Student account deleted successfully',
    data: { deletedStudentId: id },
  });
});

module.exports = {
  getOwnProfile,
  updateOwnProfile,
  listStudents,
  getStudentById,
  updateStudentById,
  deleteStudentById,
  buildStudentQueryPipeline,
  formatStudentResponse,
};

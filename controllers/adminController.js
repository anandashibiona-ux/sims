/**
 * Handles Admin Command Center operations: user/faculty management, bulk student
 * actions, streaming CSV exports, login audit logs, and aggregated statistics.
 */
const mongoose = require('mongoose');
const User = require('../models/User');
const Student = require('../models/Student');
const StudentPhoto = require('../models/StudentPhoto');
const LoginActivity = require('../models/LoginActivity');
const Announcement = require('../models/Announcement');
const Result = require('../models/Result');
const ServiceRequest = require('../models/ServiceRequest');
const CampusEvent = require('../models/CampusEvent');
const Mentor = require('../models/Mentor');
const MentorInquiry = require('../models/MentorInquiry');
const FeeRecord = require('../models/FeeRecord');
const asyncHandler = require('../utils/asyncHandler');
const {
  isPlainObject,
  escapeRegex,
  validateStringField,
  validateName,
  validateEmail,
  validatePassword,
  validateDepartment,
  parsePagination,
  runWithTransactionFallback,
  validateStudentCreatePayload,
  createStudentAccount,
  getCachedAdminStats,
  setCachedAdminStats,
  invalidateAdminStatsCache,
} = require('../utils/helpers');
const { buildStudentQueryPipeline, formatStudentResponse } = require('./studentController');
const { cleanupStudentCampusData, syncFacultyMentorForUser } = require('./campusController');
const { createCursorReadable, createCsvTransformStream } = require('../utils/csvStream');

const FACULTY_ALLOWED_FIELDS = new Set(['name', 'email', 'password', 'department', 'designation', 'officeRoom', 'officeHours', 'specialization']);
const ALLOWED_ROLES_FILTER = new Set(['admin', 'faculty', 'student']);
const ASSIGNABLE_ROLES = new Set(['faculty', 'student']);

function validateBulkStudentIds(body, extraAllowedKeys = []) {
  if (!isPlainObject(body)) {
    return { errors: { body: 'Invalid request body' }, ids: [] };
  }

  const allowed = new Set(['studentIds', ...extraAllowedKeys]);
  const errors = {};
  for (const key of Object.keys(body)) {
    if (!allowed.has(key)) errors[key] = `Unexpected field: ${key}`;
  }

  const seen = new Set();
  const ids = [];
  if (!Array.isArray(body.studentIds) || body.studentIds.length === 0) {
    errors.studentIds = 'Provide at least one student ID';
  } else if (body.studentIds.length > 100) {
    errors.studentIds = 'Cannot process more than 100 students at once';
  } else {
    for (const rawId of body.studentIds) {
      if (typeof rawId !== 'string' || !mongoose.isValidObjectId(rawId.trim())) {
        errors.studentIds = 'All student IDs must be valid ObjectIds';
        break;
      }
      const normalized = rawId.trim();
      if (!seen.has(normalized)) {
        seen.add(normalized);
        ids.push(normalized);
      }
    }
  }

  return { errors, ids };
}

async function loadEditableNonAdminUser(id, currentUserId, actionLabel) {
  if (id === currentUserId.toString()) {
    const err = new Error(`You cannot change your own ${actionLabel}.`);
    err.statusCode = 400;
    throw err;
  }

  const targetUser = await User.findById(id).select('-password');
  if (!targetUser) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }
  if (targetUser.role === 'admin') {
    const err = new Error(`Admin account ${actionLabel} cannot be modified.`);
    err.statusCode = 403;
    throw err;
  }
  return targetUser;
}

/**
 * GET /api/admin/users
 * Admin lists all user accounts with filters (role, isActive, search) and pagination.
 */
const listUsers = asyncHandler(async (req, res) => {
  const errors = {};
  const filter = {};

  if (req.query.role !== undefined && req.query.role !== '') {
    if (typeof req.query.role !== 'string') {
      errors.role = 'Role filter must be a string';
    } else {
      const roleVal = req.query.role.trim().toLowerCase();
      if (!ALLOWED_ROLES_FILTER.has(roleVal)) errors.role = 'Role filter must be admin, faculty, or student';
      else filter.role = roleVal;
    }
  }

  if (req.query.isActive !== undefined && req.query.isActive !== '') {
    if (typeof req.query.isActive !== 'string') {
      errors.isActive = 'isActive filter must be true or false';
    } else {
      const s = req.query.isActive.trim().toLowerCase();
      if (s === 'true') filter.isActive = true;
      else if (s === 'false') filter.isActive = false;
      else errors.isActive = 'isActive filter must be true or false';
    }
  }

  if (req.query.search !== undefined && req.query.search !== '') {
    if (typeof req.query.search !== 'string') {
      errors.search = 'Search query must be a string';
    } else {
      const trimmed = req.query.search.trim();
      if (trimmed.length > 100) errors.search = 'Search query cannot exceed 100 characters';
      else if (trimmed.length > 0) {
        const pattern = new RegExp(escapeRegex(trimmed), 'i');
        filter.$or = [{ name: pattern }, { email: pattern }];
      }
    }
  }

  const { page, limit } = parsePagination(req.query, 10, 100, errors);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Invalid query parameters', errors });
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('_id name email role isActive hasPhoto createdAt')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const studentProfiles = userIds.length
    ? await Student.find({ user: { $in: userIds } }).select('user').lean()
    : [];
  const profileUserIds = new Set(studentProfiles.map((s) => s.user.toString()));

  const items = users.map((u) => ({
    id: u._id,
    name: u.name,
    email: u.email,
    role: u.role,
    isActive: u.isActive,
    hasPhoto: Boolean(u.hasPhoto),
    hasStudentProfile: profileUserIds.has(u._id.toString()),
    createdAt: u.createdAt,
  }));

  return res.status(200).json({
    success: true,
    message: 'Users fetched successfully',
    data: { items, page, limit, total },
  });
});

/**
 * POST /api/admin/faculty
 * Admin creates a faculty User account (no Student profile).
 */
const createFaculty = asyncHandler(async (req, res) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: { body: 'Invalid request body' },
    });
  }

  const errors = {};
  for (const key of Object.keys(req.body)) {
    if (!FACULTY_ALLOWED_FIELDS.has(key)) errors[key] = `Unexpected field: ${key}`;
  }

  const nameCheck = validateName(req.body.name);
  if (nameCheck.error) errors.name = nameCheck.error;
  const emailCheck = validateEmail(req.body.email);
  if (emailCheck.error) errors.email = emailCheck.error;
  const passwordCheck = validatePassword(req.body.password);
  if (passwordCheck.error) errors.password = passwordCheck.error;

  const mentorOverrides = {};
  if (req.body.department !== undefined && req.body.department !== '') {
    const dp = validateDepartment(req.body.department);
    if (dp.error) errors.department = dp.error;
    else mentorOverrides.department = dp.value;
  }
  if (req.body.designation !== undefined && req.body.designation !== '') {
    const dsg = validateStringField(req.body.designation, 'Designation', 1, 80);
    if (dsg.error) errors.designation = dsg.error;
    else mentorOverrides.designation = dsg.value;
  }
  if (req.body.officeRoom !== undefined && req.body.officeRoom !== '') {
    const or = validateStringField(req.body.officeRoom, 'Office room', 1, 60);
    if (or.error) errors.officeRoom = or.error;
    else mentorOverrides.officeRoom = or.value;
  }
  if (req.body.officeHours !== undefined && req.body.officeHours !== '') {
    const oh = validateStringField(req.body.officeHours, 'Office hours', 1, 80);
    if (oh.error) errors.officeHours = oh.error;
    else mentorOverrides.officeHours = oh.value;
  }
  if (req.body.specialization !== undefined && req.body.specialization !== '') {
    const sp = validateStringField(req.body.specialization, 'Specialization', 1, 140);
    if (sp.error) errors.specialization = sp.error;
    else mentorOverrides.specialization = sp.value;
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const existing = await User.findOne({ email: emailCheck.value }).select('_id').lean();
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'Email is already registered',
      errors: { email: 'Email is already registered' },
    });
  }

  const faculty = await User.create({
    name: nameCheck.value,
    email: emailCheck.value,
    password: passwordCheck.value,
    role: 'faculty',
    isActive: true,
  });

  await syncFacultyMentorForUser(faculty, mentorOverrides);
  invalidateAdminStatsCache();

  return res.status(201).json({
    success: true,
    message: 'Faculty account created successfully',
    data: {
      id: faculty._id,
      name: faculty.name,
      email: faculty.email,
      role: faculty.role,
      isActive: faculty.isActive,
      createdAt: faculty.createdAt,
    },
  });
});

/**
 * PUT /api/admin/users/:id/role
 * Admin switches a non-admin user's role between faculty and student.
 */
const updateUserRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid user ID format.' });
  }
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: { body: 'Invalid request body' },
    });
  }

  const errors = {};
  for (const key of Object.keys(req.body)) {
    if (key !== 'role') errors[key] = `Unexpected field: ${key}`;
  }

  let newRole = '';
  if (typeof req.body.role !== 'string') {
    errors.role = 'Role must be a string (faculty or student)';
  } else {
    newRole = req.body.role.trim().toLowerCase();
    if (!ASSIGNABLE_ROLES.has(newRole)) errors.role = 'Role can only be set to faculty or student';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const targetUser = await loadEditableNonAdminUser(id, req.user._id, 'role');

  if (targetUser.role === 'faculty' && newRole === 'student') {
    const studentProfile = await Student.findOne({ user: targetUser._id }).select('_id').lean();
    if (!studentProfile) {
      return res.status(400).json({
        success: false,
        message: 'Cannot assign student role because this user has no student profile.',
      });
    }
  }

  targetUser.role = newRole;
  await targetUser.save();

  if (newRole === 'faculty') {
    await syncFacultyMentorForUser(targetUser, { isActive: Boolean(targetUser.isActive) });
  } else {
    await Mentor.updateMany({ user: targetUser._id }, { $set: { isActive: false } });
  }
  invalidateAdminStatsCache();

  return res.status(200).json({
    success: true,
    message: 'User role updated successfully',
    data: {
      id: targetUser._id,
      name: targetUser.name,
      email: targetUser.email,
      role: targetUser.role,
      isActive: targetUser.isActive,
      createdAt: targetUser.createdAt,
    },
  });
});

/**
 * PATCH /api/admin/users/:id/status
 * Admin activates or deactivates a non-admin user account.
 */
const updateUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid user ID format.' });
  }
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: { body: 'Invalid request body' },
    });
  }

  const errors = {};
  for (const key of Object.keys(req.body)) {
    if (key !== 'isActive') errors[key] = `Unexpected field: ${key}`;
  }
  if (typeof req.body.isActive !== 'boolean') errors.isActive = 'isActive must be a boolean';

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const targetUser = await loadEditableNonAdminUser(id, req.user._id, 'status');
  targetUser.isActive = req.body.isActive;
  await targetUser.save();

  if (targetUser.role === 'faculty') {
    await syncFacultyMentorForUser(targetUser, { isActive: targetUser.isActive });
  }
  invalidateAdminStatsCache();

  return res.status(200).json({
    success: true,
    message: `User account ${targetUser.isActive ? 'activated' : 'deactivated'} successfully`,
    data: {
      id: targetUser._id,
      name: targetUser.name,
      email: targetUser.email,
      role: targetUser.role,
      isActive: targetUser.isActive,
      createdAt: targetUser.createdAt,
    },
  });
});

/**
 * GET /api/admin/students/export
 * Stream filtered student records as a CSV download using cursor -> Readable -> Transform -> res.
 */
function exportStudentsCsv(req, res) {
  const { errors, pipeline } = buildStudentQueryPipeline(req.query, 'faculty', false);
  if (errors) {
    return res.status(400).json({ success: false, message: 'Invalid export query parameters', errors });
  }

  const filename = `students-${new Date().toISOString().slice(0, 10)}.csv`;
  res.status(200);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  const cursor = Student.aggregate(pipeline).cursor({ batchSize: 100 });
  const readableStream = createCursorReadable(cursor);
  const csvTransform = createCsvTransformStream();

  let cleanedUp = false;
  function cleanupStreams() {
    if (cleanedUp) return;
    cleanedUp = true;
    if (!readableStream.destroyed) readableStream.destroy();
    if (!csvTransform.destroyed) csvTransform.destroy();
    if (typeof cursor.close === 'function') cursor.close().catch(() => {});
  }

  function handleStreamError(err) {
    console.error('[CSV Export Stream Error]:', err.message);
    cleanupStreams();
    if (!res.destroyed) res.destroy(err);
  }

  if (typeof cursor.on === 'function') cursor.on('error', handleStreamError);
  readableStream.on('error', handleStreamError);
  csvTransform.on('error', handleStreamError);
  res.on('error', (err) => {
    console.error('[CSV Response Stream Error]:', err.message);
    cleanupStreams();
  });
  res.on('close', () => {
    if (!res.writableFinished) cleanupStreams();
  });

  readableStream.pipe(csvTransform).pipe(res);
}

/**
 * GET /api/admin/stats
 * Aggregate student, faculty, status, 7-day & 14-day trends using single-pass $facet pipelines.
 */
const getAdminStats = asyncHandler(async (req, res) => {
  const cached = getCachedAdminStats();
  if (cached) {
    return res.status(200).json({
      success: true,
      message: 'Admin statistics fetched successfully',
      data: cached,
    });
  }

  const now = Date.now();
  const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const fourteenDaysAgo = new Date(now - 14 * 24 * 60 * 60 * 1000);
  const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000);

  const utcStart14 = new Date();
  utcStart14.setUTCHours(0, 0, 0, 0);
  utcStart14.setUTCDate(utcStart14.getUTCDate() - 13);

  const [
    studentStatsArr,
    userStatsArr,
    failedLogins24h,
    totalAnnouncements,
    pendingServices,
    feeAggArr,
    openInquiries,
    upcomingEvents,
    publishedResults,
    activeMentors,
  ] = await Promise.all([
    Student.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: 'user',
          foreignField: '_id',
          pipeline: [
            { $match: { role: 'student' } },
            { $project: { name: 1, email: 1, role: 1 } },
          ],
          as: 'userDoc',
        },
      },
      { $unwind: '$userDoc' },
      {
        $facet: {
          total: [{ $count: 'count' }],
          last7d: [{ $match: { createdAt: { $gte: sevenDaysAgo } } }, { $count: 'count' }],
          prev7d: [
            { $match: { createdAt: { $gte: fourteenDaysAgo, $lt: sevenDaysAgo } } },
            { $count: 'count' },
          ],
          daily: [
            { $match: { createdAt: { $gte: utcStart14 } } },
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
          departments: [
            { $match: { department: { $type: 'string', $not: /@/ } } },
            { $group: { _id: '$department', count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
          ],
          recent: [
            { $sort: { createdAt: -1 } },
            { $limit: 5 },
            {
              $project: {
                _id: 0,
                id: '$_id',
                userId: '$userDoc._id',
                name: '$userDoc.name',
                email: '$userDoc.email',
                registrationNo: 1,
                department: 1,
                year: 1,
                createdAt: 1,
              },
            },
          ],
        },
      },
    ]),
    User.aggregate([
      {
        $group: {
          _id: null,
          totalFaculty: { $sum: { $cond: [{ $eq: ['$role', 'faculty'] }, 1, 0] } },
          activeUsers: { $sum: { $cond: ['$isActive', 1, 0] } },
          inactiveUsers: { $sum: { $cond: ['$isActive', 0, 1] } },
          facultyLast7d: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$role', 'faculty'] }, { $gte: ['$createdAt', sevenDaysAgo] }] },
                1,
                0,
              ],
            },
          },
          facultyPrev7d: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$role', 'faculty'] },
                    { $gte: ['$createdAt', fourteenDaysAgo] },
                    { $lt: ['$createdAt', sevenDaysAgo] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    LoginActivity.countDocuments({ status: 'failed', loginTime: { $gte: oneDayAgo } }),
    Announcement.estimatedDocumentCount(),
    ServiceRequest.countDocuments({ status: { $in: ['pending', 'in_review'] } }),
    FeeRecord.aggregate([
      {
        $group: {
          _id: null,
          submittedFees: { $sum: { $cond: [{ $eq: ['$status', 'submitted'] }, 1, 0] } },
          overdueFees: { $sum: { $cond: [{ $eq: ['$status', 'overdue'] }, 1, 0] } },
          balanceDueTotal: { $sum: { $cond: [{ $ne: ['$status', 'paid'] }, '$amount', 0] } },
          collectedTotal: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$amount', 0] } },
        },
      },
    ]),
    MentorInquiry.countDocuments({ status: 'open' }),
    CampusEvent.countDocuments({ isOpen: true }),
    Result.estimatedDocumentCount(),
    Mentor.countDocuments({ isActive: true }),
  ]);

  const feeSummary = feeAggArr[0] || {};

  const sf = studentStatsArr[0] || {};
  const uf = userStatsArr[0] || {};

  const totalStudents = sf.total?.[0]?.count || 0;
  const recentRegistrations7d = sf.last7d?.[0]?.count || 0;
  const studentsPrev7d = sf.prev7d?.[0]?.count || 0;
  const totalFaculty = uf.totalFaculty || 0;
  const activeUsers = uf.activeUsers || 0;
  const inactiveUsers = uf.inactiveUsers || 0;
  const facultyLast7d = uf.facultyLast7d || 0;
  const facultyPrev7d = uf.facultyPrev7d || 0;

  const dailyMap = new Map((sf.daily || []).map((d) => [d._id, d.count]));
  const registrationsByDay = [];
  for (let i = 0; i < 14; i += 1) {
    const dt = new Date(utcStart14);
    dt.setUTCDate(utcStart14.getUTCDate() + i);
    const key = dt.toISOString().slice(0, 10);
    registrationsByDay.push({ date: key, count: dailyMap.get(key) || 0 });
  }

  const allDeptRows = (sf.departments || []).filter((d) => Boolean(d._id));
  const studentsByDepartment = allDeptRows.slice(0, 8).map((d) => ({
    department: d._id,
    count: d.count,
  }));
  const departments = allDeptRows.map((d) => d._id).sort();

  const statsData = {
    totalStudents,
    totalFaculty,
    activeUsers,
    inactiveUsers,
    recentRegistrations7d,
    registrationsByDay,
    previousPeriod: {
      studentsLast7d: recentRegistrations7d,
      studentsPrev7d,
      studentsDelta7d: recentRegistrations7d - studentsPrev7d,
      facultyLast7d,
      facultyPrev7d,
      facultyDelta7d: facultyLast7d - facultyPrev7d,
    },
    studentsByDepartment,
    recentRegistrations: sf.recent || [],
    departments,
    failedLogins24h,
    totalAnnouncements,
    operationsSummary: {
      pendingServices,
      submittedFees: feeSummary.submittedFees || 0,
      overdueFees: feeSummary.overdueFees || 0,
      balanceDueTotal: feeSummary.balanceDueTotal || 0,
      collectedTotal: feeSummary.collectedTotal || 0,
      openInquiries,
      upcomingEvents,
      activeMentors,
      publishedResults,
    },
  };
  setCachedAdminStats(statsData);

  return res.status(200).json({
    success: true,
    message: 'Admin statistics fetched successfully',
    data: statsData,
  });
});

/**
 * GET /api/admin/users/:id/activity
 * Admin fetches the last 10 LoginActivity records for a specific user (used in detail drawer).
 */
const getUserActivityByAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid user ID format.' });
  }

  const [userExists, records] = await Promise.all([
    User.exists({ _id: id }),
    LoginActivity.find({ user: id })
      .sort({ loginTime: -1 })
      .limit(10)
      .select('loginTime status ipAddress')
      .lean(),
  ]);

  if (!userExists) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  return res.status(200).json({
    success: true,
    message: 'User login activity fetched successfully',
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
 * GET /api/admin/activity
 * Return paginated login activity records, last-24h failure count, and daily telemetry.
 */
const getAdminActivity = asyncHandler(async (req, res) => {
  const { query } = req;
  const errors = {};
  const filter = {};

  if (query.status !== undefined && query.status !== '') {
    if (typeof query.status !== 'string') {
      errors.status = 'Status filter must be a string';
    } else {
      const cleanStatus = query.status.trim().toLowerCase();
      if (cleanStatus !== 'success' && cleanStatus !== 'failed') errors.status = 'Status must be success or failed';
      else filter.status = cleanStatus;
    }
  }

  let days = null;
  if (query.days !== undefined && query.days !== '') {
    if (typeof query.days !== 'string' || !/^\d+$/.test(query.days.trim())) {
      errors.days = 'Days filter must be a positive integer';
    } else {
      days = Number.parseInt(query.days.trim(), 10);
      if (days < 1 || days > 365) errors.days = 'Days filter must be between 1 and 365';
      else filter.loginTime = { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) };
    }
  }

  if (query.search !== undefined && query.search !== '') {
    if (typeof query.search !== 'string') {
      errors.search = 'Search query must be a string';
    } else {
      const trimmed = query.search.trim();
      if (trimmed.length > 100) errors.search = 'Search query cannot exceed 100 characters';
      else if (trimmed.length > 0) {
        const pattern = new RegExp(escapeRegex(trimmed), 'i');
        filter.$or = [{ email: pattern }, { ipAddress: pattern }];
      }
    }
  }

  const { page, limit } = parsePagination(query, 15, 100, errors);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Invalid query parameters', errors });
  }

  const seriesDays = days ? Math.min(days, 30) : 14;
  const last24hCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const utcSeriesStart = new Date();
  utcSeriesStart.setUTCHours(0, 0, 0, 0);
  utcSeriesStart.setUTCDate(utcSeriesStart.getUTCDate() - (seriesDays - 1));

  const [records, total, failedLast24h, dailyAgg] = await Promise.all([
    LoginActivity.find(filter)
      .sort({ loginTime: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('user email loginTime status ipAddress')
      .lean(),
    LoginActivity.countDocuments(filter),
    LoginActivity.countDocuments({ status: 'failed', loginTime: { $gte: last24hCutoff } }),
    LoginActivity.aggregate([
      { $match: { loginTime: { $gte: utcSeriesStart } } },
      {
        $group: {
          _id: {
            day: { $dateToString: { format: '%Y-%m-%d', date: '$loginTime' } },
            status: '$status',
          },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const dayMap = new Map();
  for (let i = 0; i < seriesDays; i += 1) {
    const dt = new Date(utcSeriesStart);
    dt.setUTCDate(utcSeriesStart.getUTCDate() + i);
    const key = dt.toISOString().slice(0, 10);
    dayMap.set(key, { date: key, success: 0, failed: 0 });
  }
  for (const row of dailyAgg) {
    const bucket = dayMap.get(row._id?.day);
    if (bucket && (row._id.status === 'success' || row._id.status === 'failed')) {
      bucket[row._id.status] = row.count;
    }
  }

  return res.status(200).json({
    success: true,
    message: 'Login activity fetched successfully',
    data: {
      items: records.map((r) => ({
        id: r._id,
        userId: r.user || null,
        email: r.email,
        loginTime: r.loginTime,
        status: r.status,
        ipAddress: r.ipAddress,
      })),
      page,
      limit,
      total,
      failedLast24h,
      dailySeries: Array.from(dayMap.values()),
    },
  });
});

/**
 * POST /api/admin/students
 * Admin creates a student User + Student profile atomically.
 */
const createStudentByAdmin = asyncHandler(async (req, res) => {
  const { errors, clean } = validateStudentCreatePayload(req.body, {
    requireConfirm: false,
    rejectPrivilegedFields: false,
  });
  if (errors) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const { userDoc, studentDoc } = await createStudentAccount(clean);

  return res.status(201).json({
    success: true,
    message: 'Student account created successfully',
    data: formatStudentResponse(studentDoc, userDoc, 'admin'),
  });
});

/**
 * PATCH /api/admin/students/bulk-status
 * Admin activates or deactivates multiple student user accounts at once.
 */
const bulkUpdateStudentStatus = asyncHandler(async (req, res) => {
  const { errors, ids } = validateBulkStudentIds(req.body, ['isActive']);
  if (typeof req.body?.isActive !== 'boolean') errors.isActive = 'isActive must be a boolean';
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const students = await Student.find({ _id: { $in: ids } }).populate('user', 'role').lean();
  const eligibleUserIds = [];
  let skippedCount = 0;

  for (const s of students) {
    if (!s.user || s.user.role === 'admin' || s.user._id.toString() === req.user._id.toString()) {
      skippedCount += 1;
    } else {
      eligibleUserIds.push(s.user._id);
    }
  }

  const result = eligibleUserIds.length
    ? await User.updateMany(
        { _id: { $in: eligibleUserIds }, role: { $ne: 'admin' } },
        { $set: { isActive: req.body.isActive } }
      )
    : { modifiedCount: 0 };
  if (result.modifiedCount > 0) invalidateAdminStatsCache();

  return res.status(200).json({
    success: true,
    message: `${eligibleUserIds.length} student account(s) ${req.body.isActive ? 'activated' : 'deactivated'}`,
    data: {
      matchedCount: eligibleUserIds.length,
      updatedCount: result.modifiedCount || 0,
      skippedCount,
    },
  });
});

/**
 * POST /api/admin/students/bulk-delete
 * Admin deletes multiple student profiles and linked user accounts atomically.
 */
const bulkDeleteStudents = asyncHandler(async (req, res) => {
  const { errors, ids } = validateBulkStudentIds(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const students = await Student.find({ _id: { $in: ids } }).populate('user', 'role').lean();
  const deletableStudentIds = [];
  const deletableUserIds = [];
  let skippedCount = 0;

  for (const s of students) {
    if (!s.user || s.user.role === 'admin' || s.user._id.toString() === req.user._id.toString()) {
      skippedCount += 1;
      continue;
    }
    deletableStudentIds.push(s._id);
    deletableUserIds.push(s.user._id);
  }

  if (deletableStudentIds.length > 0) {
    const runDelete = async (session) => {
      await cleanupStudentCampusData(deletableStudentIds, session);
      await StudentPhoto.deleteMany({ student: { $in: deletableStudentIds } }, { session });
      await Student.deleteMany({ _id: { $in: deletableStudentIds } }, { session });
      await User.deleteMany({ _id: { $in: deletableUserIds } }, { session });
    };

    await runWithTransactionFallback(
      (session) => runDelete(session),
      () => runDelete(null)
    );
    invalidateAdminStatsCache();
  }

  return res.status(200).json({
    success: true,
    message: `${deletableStudentIds.length} student account(s) deleted`,
    data: { deletedCount: deletableStudentIds.length, skippedCount },
  });
});

module.exports = {
  listUsers,
  createFaculty,
  updateUserRole,
  updateUserStatus,
  exportStudentsCsv,
  getAdminStats,
  getUserActivityByAdmin,
  getAdminActivity,
  createStudentByAdmin,
  bulkUpdateStudentStatus,
  bulkDeleteStudents,
};

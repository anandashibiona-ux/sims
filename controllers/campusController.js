/**
 * Implements campus module controllers: Academic Results + CSV import,
 * Services Desk, Campus Calendar, Events Registration, Contact Mentors, and Fees.
 */
const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');
const Student = require('../models/Student');
const Result = require('../models/Result');
const ServiceRequest = require('../models/ServiceRequest');
const CalendarItem = require('../models/CalendarItem');
const CampusEvent = require('../models/CampusEvent');
const Mentor = require('../models/Mentor');
const MentorInquiry = require('../models/MentorInquiry');
const FeeRecord = require('../models/FeeRecord');
const asyncHandler = require('../utils/asyncHandler');
const {
  isPlainObject,
  validateStringField,
  validateName,
  validateEmail,
  validateDepartment,
  parsePagination,
  invalidateAdminStatsCache,
} = require('../utils/helpers');

function resolveCampusQueryPaging(query) {
  const hasPaging =
    (query.page !== undefined && query.page !== '') ||
    (query.limit !== undefined && query.limit !== '');
  if (!hasPaging) return { skip: 0, limit: 100, errors: null };
  const errors = {};
  const { page, limit } = parsePagination(query, 10, 100, errors);
  if (Object.keys(errors).length > 0) return { errors, skip: 0, limit: 100 };
  return { skip: (page - 1) * limit, limit, errors: null };
}

const GRADE_POINTS = { O: 10, 'A+': 9, A: 8, 'B+': 7, B: 6, C: 5, P: 4, F: 0 };
const ALLOWED_GRADES = new Set(Object.keys(GRADE_POINTS));
const SERVICE_CATEGORIES = new Set([
  'Bonafide Certificate',
  'Official Transcript',
  'ID Card Reissue',
  'Fee Clearance Letter',
  'Hostel / Transport Pass',
  'Other',
]);
const SERVICE_PRIORITIES = new Set(['normal', 'urgent']);
const SERVICE_STATUSES = new Set(['pending', 'in_review', 'approved', 'ready', 'rejected']);
const CALENDAR_CATEGORIES = new Set(['academic', 'exam', 'holiday', 'deadline', 'event']);
const EVENT_CATEGORIES = new Set(['Tech', 'Workshop', 'Career', 'Cultural', 'Sports', 'Seminar']);
const FEE_CATEGORIES = new Set(['Tuition', 'Hostel', 'Examination', 'Lab & Library', 'Events / Misc']);
const FEE_STATUSES = new Set(['pending', 'submitted', 'paid', 'overdue']);
const FEE_PAY_MODES = new Set(['UPI', 'NetBanking', 'Card', 'Bank Challan', 'Admin Recorded']);

/**
 * Clean up all campus child records when deleting one or more students.
 */
async function cleanupStudentCampusData(studentIds, session = null) {
  const ids = (Array.isArray(studentIds) ? studentIds : [studentIds]).filter(Boolean);
  if (ids.length === 0) return;
  const opts = session ? { session } : {};
  await Result.deleteMany({ student: { $in: ids } }, opts);
  await ServiceRequest.deleteMany({ student: { $in: ids } }, opts);
  await MentorInquiry.deleteMany({ student: { $in: ids } }, opts);
  await FeeRecord.deleteMany({ student: { $in: ids } }, opts);
  await CampusEvent.updateMany(
    { 'registrations.student': { $in: ids } },
    { $pull: { registrations: { student: { $in: ids } } } },
    opts
  );
}

async function resolveStudentForUser(userId) {
  const student = await Student.findOne({ user: userId })
    .select('_id registrationNo department year')
    .lean();
  if (!student) {
    const err = new Error('Student profile not found.');
    err.statusCode = 404;
    throw err;
  }
  return student;
}

function checkAllowedKeys(body, allowedSet) {
  const errors = {};
  for (const key of Object.keys(body)) {
    if (!allowedSet.has(key)) errors[key] = `Unexpected field: ${key}`;
  }
  return errors;
}

function parseNumberField(raw, label, { min, max, integer = false }) {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return { error: `${label} must be a valid number` };
  if (integer && !Number.isInteger(num)) return { error: `${label} must be a whole number` };
  if (num < min || num > max) return { error: `${label} must be between ${min} and ${max}` };
  return { value: num };
}

function parseDateField(raw, label) {
  if (!raw) return { error: `${label} is required` };
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return { error: `${label} must be a valid date` };
  return { value: parsed };
}

function computeGradeFromMarks(marks, maxMarks) {
  const pct = maxMarks > 0 ? (marks / maxMarks) * 100 : 0;
  if (pct >= 90) return 'O';
  if (pct >= 80) return 'A+';
  if (pct >= 70) return 'A';
  if (pct >= 60) return 'B+';
  if (pct >= 50) return 'B';
  if (pct >= 45) return 'C';
  if (pct >= 40) return 'P';
  return 'F';
}

function formatStudentRef(stuDoc) {
  if (!stuDoc || typeof stuDoc !== 'object' || !stuDoc._id) {
    return { studentId: stuDoc || null, studentName: 'Unknown Student', registrationNo: '-', department: '-' };
  }
  return {
    studentId: stuDoc._id,
    studentName: stuDoc.user?.name || 'Unknown Student',
    studentEmail: stuDoc.user?.email || '',
    registrationNo: stuDoc.registrationNo || '-',
    department: stuDoc.department || '-',
    year: stuDoc.year || null,
  };
}

function generateReceiptNo() {
  return `SIMS-RCP-${crypto.randomInt(100000, 999999)}`;
}

/* ============================================================================
 * 1. ACADEMIC RESULTS
 * ========================================================================== */

function formatResult(doc) {
  const stu = formatStudentRef(doc.student);
  return {
    id: doc._id,
    ...stu,
    semester: doc.semester,
    examSession: doc.examSession,
    courseCode: doc.courseCode,
    subject: doc.subject,
    credits: doc.credits,
    marks: doc.marks,
    maxMarks: doc.maxMarks,
    grade: doc.grade,
    status: doc.status,
    createdAt: doc.createdAt,
  };
}

function summarizeResults(items) {
  let totalPoints = 0;
  let totalWeightedCredits = 0;
  let earnedCredits = 0;
  let passedCount = 0;
  const semestersSet = new Set();

  for (const r of items) {
    semestersSet.add(r.semester);
    const credits = Number(r.credits) || 0;
    const gp = GRADE_POINTS[r.grade] ?? 0;
    totalPoints += gp * credits;
    totalWeightedCredits += credits;
    if (r.status === 'pass') {
      passedCount += 1;
      earnedCredits += credits;
    }
  }

  return {
    cgpa: totalWeightedCredits > 0 ? Number((totalPoints / totalWeightedCredits).toFixed(2)) : 0,
    totalSubjects: items.length,
    passedCount,
    earnedCredits: Number(earnedCredits.toFixed(1)),
    semesters: Array.from(semestersSet).sort((a, b) => a - b),
  };
}

const getResults = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'student') {
    const stu = await resolveStudentForUser(req.user._id);
    filter.student = stu._id;
  } else if (req.query.studentId) {
    if (!mongoose.isValidObjectId(req.query.studentId)) {
      return res.status(400).json({ success: false, message: 'Invalid studentId filter.' });
    }
    filter.student = req.query.studentId;
  }

  if (req.query.semester) {
    const semCheck = parseNumberField(req.query.semester, 'Semester', { min: 1, max: 12, integer: true });
    if (semCheck.error) {
      return res.status(400).json({ success: false, message: semCheck.error });
    }
    filter.semester = semCheck.value;
  }

  const { errors: pagingErrors, skip, limit } = resolveCampusQueryPaging(req.query);
  if (pagingErrors) return res.status(400).json({ success: false, message: 'Validation failed', errors: pagingErrors });
  const docs = await Result.find(filter)
    .populate({ path: 'student', select: 'registrationNo department year user', populate: { path: 'user', select: 'name email' } })
    .sort({ semester: -1, createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const items = docs.map(formatResult);
  return res.status(200).json({
    success: true,
    message: 'Results fetched successfully',
    data: { items, summary: summarizeResults(items) },
  });
});

function validateResultPayload(body, isUpdate = false) {
  if (!isPlainObject(body)) return { errors: { body: 'Invalid request body' }, clean: null };
  const allowed = new Set(['studentId', 'semester', 'examSession', 'courseCode', 'subject', 'credits', 'marks', 'maxMarks', 'grade']);
  const errors = checkAllowedKeys(body, allowed);
  const clean = {};

  if (!isUpdate) {
    if (!body.studentId || !mongoose.isValidObjectId(body.studentId)) errors.studentId = 'Valid studentId is required';
    else clean.student = body.studentId;
  }

  if (!isUpdate || body.semester !== undefined) {
    const sem = parseNumberField(body.semester, 'Semester', { min: 1, max: 12, integer: true });
    if (sem.error) errors.semester = sem.error;
    else clean.semester = sem.value;
  }

  if (!isUpdate || body.courseCode !== undefined) {
    const cc = validateStringField(body.courseCode, 'Course code', 2, 20);
    if (cc.error) errors.courseCode = cc.error;
    else clean.courseCode = cc.value.toUpperCase();
  }

  if (!isUpdate || body.subject !== undefined) {
    const subj = validateStringField(body.subject, 'Subject', 2, 100);
    if (subj.error) errors.subject = subj.error;
    else clean.subject = subj.value;
  }

  if (body.examSession !== undefined) {
    const ses = validateStringField(body.examSession, 'Exam session', 1, 40);
    if (ses.error) errors.examSession = ses.error;
    else clean.examSession = ses.value;
  }

  if (body.credits !== undefined) {
    const cr = parseNumberField(body.credits, 'Credits', { min: 0.5, max: 12 });
    if (cr.error) errors.credits = cr.error;
    else clean.credits = cr.value;
  }

  if (body.maxMarks !== undefined) {
    const mm = parseNumberField(body.maxMarks, 'Max marks', { min: 1, max: 1000 });
    if (mm.error) errors.maxMarks = mm.error;
    else clean.maxMarks = mm.value;
  }

  if (!isUpdate || body.marks !== undefined) {
    const mk = parseNumberField(body.marks, 'Marks', { min: 0, max: 1000 });
    if (mk.error) errors.marks = mk.error;
    else clean.marks = mk.value;
  }

  if (clean.marks !== undefined && clean.maxMarks !== undefined && clean.marks > clean.maxMarks) {
    errors.marks = 'Marks cannot exceed maximum marks';
  }

  if (body.grade !== undefined && body.grade !== '') {
    const g = String(body.grade).trim().toUpperCase();
    if (!ALLOWED_GRADES.has(g)) errors.grade = 'Grade must be one of O, A+, A, B+, B, C, P, F';
    else clean.grade = g;
  }

  return Object.keys(errors).length > 0 ? { errors, clean: null } : { errors: null, clean };
}

const createResult = asyncHandler(async (req, res) => {
  const { errors, clean } = validateResultPayload(req.body, false);
  if (errors) return res.status(400).json({ success: false, message: 'Validation failed', errors });

  const studentExists = await Student.exists({ _id: clean.student });
  if (!studentExists) return res.status(404).json({ success: false, message: 'Student not found.' });

  const maxMarks = clean.maxMarks || 100;
  if (clean.marks > maxMarks) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors: { marks: 'Marks cannot exceed maximum marks' } });
  }
  const grade = clean.grade || computeGradeFromMarks(clean.marks, maxMarks);
  const status = grade === 'F' ? 'fail' : 'pass';

  const doc = await Result.create({ ...clean, maxMarks, grade, status, publishedBy: req.user._id });
  invalidateAdminStatsCache();
  const populated = await Result.findById(doc._id)
    .populate({ path: 'student', select: 'registrationNo department year user', populate: { path: 'user', select: 'name email' } })
    .lean();

  return res.status(201).json({
    success: true,
    message: 'Student result published successfully',
    data: formatResult(populated),
  });
});

const updateResult = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid result ID.' });

  const { errors, clean } = validateResultPayload(req.body, true);
  if (errors) return res.status(400).json({ success: false, message: 'Validation failed', errors });

  const doc = await Result.findById(id);
  if (!doc) return res.status(404).json({ success: false, message: 'Result record not found.' });

  Object.assign(doc, clean);
  if (doc.marks > doc.maxMarks) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors: { marks: 'Marks cannot exceed maximum marks' } });
  }
  if (!clean.grade && (clean.marks !== undefined || clean.maxMarks !== undefined)) {
    doc.grade = computeGradeFromMarks(doc.marks, doc.maxMarks);
  }
  doc.status = doc.grade === 'F' ? 'fail' : 'pass';
  await doc.save();

  const populated = await Result.findById(doc._id)
    .populate({ path: 'student', select: 'registrationNo department year user', populate: { path: 'user', select: 'name email' } })
    .lean();

  return res.status(200).json({
    success: true,
    message: 'Result updated successfully',
    data: formatResult(populated),
  });
});

const deleteResult = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid result ID.' });

  const deleted = await Result.findByIdAndDelete(id).select('_id').lean();
  if (!deleted) return res.status(404).json({ success: false, message: 'Result record not found.' });
  invalidateAdminStatsCache();

  return res.status(200).json({ success: true, message: 'Result deleted successfully', data: { id } });
});

const MAX_RESULTS_CSV_ROWS = 500;
const CSV_HEADER_ALIASES = {
  registrationno: 'registrationNo',
  regno: 'registrationNo',
  rollno: 'registrationNo',
  roll: 'registrationNo',
  email: 'email',
  studentemail: 'email',
  useremail: 'email',
  semester: 'semester',
  sem: 'semester',
  examsession: 'examSession',
  session: 'examSession',
  coursecode: 'courseCode',
  code: 'courseCode',
  subject: 'subject',
  subjecttitle: 'subject',
  coursetitle: 'subject',
  title: 'subject',
  credits: 'credits',
  credit: 'credits',
  marks: 'marks',
  mark: 'marks',
  score: 'marks',
  maxmarks: 'maxMarks',
  totalmarks: 'maxMarks',
  max: 'maxMarks',
  grade: 'grade',
};

function parseCsvText(rawText) {
  const text = String(rawText || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);
  return rows;
}

const importResultsCsv = asyncHandler(async (req, res) => {
  let csvString = '';
  if (req.file && Buffer.isBuffer(req.file.buffer)) {
    csvString = req.file.buffer.toString('utf8');
  } else if (isPlainObject(req.body) && typeof req.body.csv === 'string') {
    csvString = req.body.csv;
  }

  if (!csvString.trim()) {
    return res.status(400).json({ success: false, message: 'Provide a non-empty CSV file to import.' });
  }

  const matrix = parseCsvText(csvString);
  if (matrix.length < 2) {
    return res.status(400).json({
      success: false,
      message: 'CSV must include a header row and at least one result row.',
    });
  }

  const headers = matrix[0].map((h) => CSV_HEADER_ALIASES[h.toLowerCase().replace(/[^a-z0-9]/g, '')] || '');
  const colIndex = {};
  headers.forEach((key, idx) => {
    if (key && colIndex[key] === undefined) colIndex[key] = idx;
  });

  const hasIdCol = colIndex.registrationNo !== undefined || colIndex.email !== undefined;
  const missingCols = ['semester', 'courseCode', 'subject', 'marks'].filter((k) => colIndex[k] === undefined);
  if (!hasIdCol) missingCols.unshift('registrationNo (or email)');
  if (missingCols.length > 0) {
    return res.status(400).json({
      success: false,
      message: `CSV is missing required column(s): ${missingCols.join(', ')}`,
    });
  }

  const dataRows = matrix.slice(1);
  if (dataRows.length > MAX_RESULTS_CSV_ROWS) {
    return res.status(400).json({
      success: false,
      message: `Maximum ${MAX_RESULTS_CSV_ROWS} result rows per CSV import.`,
    });
  }

  const getCell = (r, key) => (colIndex[key] !== undefined ? (r[colIndex[key]] || '').trim() : '');
  const regSet = new Set();
  const emailSet = new Set();
  for (const r of dataRows) {
    const reg = getCell(r, 'registrationNo').toUpperCase();
    const em = getCell(r, 'email').toLowerCase();
    if (reg) regSet.add(reg);
    if (em) emailSet.add(em);
  }

  // Batch student resolution (O(1) queries total instead of N+1 per-row queries)
  const stuByReg = new Map();
  if (regSet.size > 0) {
    const stus = await Student.find({ registrationNo: { $in: Array.from(regSet) } })
      .select('_id registrationNo')
      .lean();
    stus.forEach((s) => stuByReg.set(s.registrationNo, s._id));
  }

  const stuByEmail = new Map();
  if (emailSet.size > 0) {
    const users = await User.find({ email: { $in: Array.from(emailSet) }, role: 'student' })
      .select('_id email')
      .lean();
    if (users.length > 0) {
      const emailByUserId = new Map(users.map((u) => [String(u._id), u.email]));
      const emailStus = await Student.find({ user: { $in: users.map((u) => u._id) } })
        .select('_id user')
        .lean();
      emailStus.forEach((s) => {
        const em = emailByUserId.get(String(s.user));
        if (em) stuByEmail.set(em, s._id);
      });
    }
  }

  const ops = [];
  const errors = [];
  const defaultSession = typeof req.body?.examSession === 'string' && req.body.examSession.trim()
    ? req.body.examSession.trim().slice(0, 40)
    : 'Regular 2026';

  for (let i = 0; i < dataRows.length; i += 1) {
    const r = dataRows[i];
    const rowNum = i + 2;
    const reg = getCell(r, 'registrationNo').toUpperCase();
    const em = getCell(r, 'email').toLowerCase();
    const identifier = reg || em || `Row ${rowNum}`;

    const studentId = (reg && stuByReg.get(reg)) || (em && stuByEmail.get(em)) || null;
    if (!studentId) {
      errors.push({ row: rowNum, identifier, message: 'No enrolled student matches registrationNo / email.' });
      continue;
    }

    const semCheck = parseNumberField(getCell(r, 'semester'), 'Semester', { min: 1, max: 12, integer: true });
    const ccCheck = validateStringField(getCell(r, 'courseCode'), 'Course code', 2, 20);
    const subjCheck = validateStringField(getCell(r, 'subject'), 'Subject', 2, 100);
    const marksCheck = parseNumberField(getCell(r, 'marks'), 'Marks', { min: 0, max: 1000 });
    const rawMax = getCell(r, 'maxMarks');
    const maxCheck = rawMax
      ? parseNumberField(rawMax, 'Max marks', { min: 1, max: 1000 })
      : { value: 100 };
    const rawCredits = getCell(r, 'credits');
    const creditsCheck = rawCredits
      ? parseNumberField(rawCredits, 'Credits', { min: 0.5, max: 12 })
      : { value: 4 };
    const rawSession = getCell(r, 'examSession');
    const sesCheck = rawSession
      ? validateStringField(rawSession, 'Exam session', 1, 40)
      : { value: defaultSession };

    const rowErr = semCheck.error || ccCheck.error || subjCheck.error || marksCheck.error
      || maxCheck.error || creditsCheck.error || sesCheck.error;
    if (rowErr) {
      errors.push({ row: rowNum, identifier, message: rowErr });
      continue;
    }
    if (marksCheck.value > maxCheck.value) {
      errors.push({ row: rowNum, identifier, message: 'Marks cannot exceed max marks.' });
      continue;
    }

    let grade = getCell(r, 'grade').toUpperCase();
    if (!grade || grade === 'AUTO') {
      grade = computeGradeFromMarks(marksCheck.value, maxCheck.value);
    } else if (!ALLOWED_GRADES.has(grade)) {
      errors.push({ row: rowNum, identifier, message: `Invalid grade "${grade}".` });
      continue;
    }

    const courseCode = ccCheck.value.toUpperCase();
    const examSession = sesCheck.value;
    const status = grade === 'F' ? 'fail' : 'pass';

    ops.push({
      updateOne: {
        filter: {
          student: studentId,
          semester: semCheck.value,
          courseCode,
          examSession,
        },
        update: {
          $set: {
            subject: subjCheck.value,
            credits: creditsCheck.value,
            marks: marksCheck.value,
            maxMarks: maxCheck.value,
            grade,
            status,
            publishedBy: req.user._id,
          },
          $setOnInsert: {
            createdAt: new Date(),
          },
        },
        upsert: true,
      },
    });
  }

  if (ops.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No valid results could be imported from the CSV.',
      errors: errors.slice(0, 25),
      data: {
        totalRows: dataRows.length,
        importedCount: 0,
        createdCount: 0,
        updatedCount: 0,
        skippedCount: errors.length,
        errors: errors.slice(0, 25),
      },
    });
  }

  const writeRes = await Result.bulkWrite(ops, { ordered: false });
  invalidateAdminStatsCache();
  const createdCount = writeRes.upsertedCount || 0;
  const updatedCount = (writeRes.modifiedCount || 0) + Math.max(0, (writeRes.matchedCount || 0) - (writeRes.modifiedCount || 0));
  const importedCount = ops.length;

  return res.status(200).json({
    success: true,
    message: `Imported ${importedCount} result${importedCount === 1 ? '' : 's'}${errors.length ? ` (${errors.length} skipped)` : ''}.`,
    data: {
      totalRows: dataRows.length,
      importedCount,
      createdCount,
      updatedCount,
      skippedCount: errors.length,
      errors: errors.slice(0, 25),
    },
  });
});

/* ============================================================================
 * 2. CAMPUS SERVICES (STUDENT REQUESTS + ADMIN DESK)
 * ========================================================================== */

function formatServiceRequest(doc) {
  const stu = formatStudentRef(doc.student);
  return {
    id: doc._id,
    ...stu,
    category: doc.category,
    subject: doc.subject,
    details: doc.details,
    priority: doc.priority,
    status: doc.status,
    adminNote: doc.adminNote || '',
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

const getServices = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'student') {
    const stu = await resolveStudentForUser(req.user._id);
    filter.student = stu._id;
  }
  if (req.query.status) {
    if (!SERVICE_STATUSES.has(req.query.status)) {
      return res.status(400).json({ success: false, message: 'Invalid status filter.' });
    }
    filter.status = req.query.status;
  }

  const { errors: pagingErrors, skip, limit } = resolveCampusQueryPaging(req.query);
  if (pagingErrors) return res.status(400).json({ success: false, message: 'Validation failed', errors: pagingErrors });
  const docs = await ServiceRequest.find(filter)
    .populate({ path: 'student', select: 'registrationNo department year user', populate: { path: 'user', select: 'name email' } })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return res.status(200).json({
    success: true,
    message: 'Service requests fetched successfully',
    data: { items: docs.map(formatServiceRequest) },
  });
});

const createServiceRequest = asyncHandler(async (req, res) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors: { body: 'Invalid request body' } });
  }
  const errors = checkAllowedKeys(req.body, new Set(['category', 'subject', 'details', 'priority']));
  const clean = { priority: 'normal' };

  if (!SERVICE_CATEGORIES.has(req.body.category)) errors.category = 'Please choose a valid service category';
  else clean.category = req.body.category;

  const subj = validateStringField(req.body.subject, 'Subject', 3, 120);
  if (subj.error) errors.subject = subj.error;
  else clean.subject = subj.value;

  const det = validateStringField(req.body.details, 'Details', 5, 600);
  if (det.error) errors.details = det.error;
  else clean.details = det.value;

  if (req.body.priority !== undefined) {
    if (!SERVICE_PRIORITIES.has(req.body.priority)) errors.priority = 'Priority must be normal or urgent';
    else clean.priority = req.body.priority;
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const stu = await resolveStudentForUser(req.user._id);
  const doc = await ServiceRequest.create({ ...clean, student: stu._id });
  invalidateAdminStatsCache();
  const populated = await ServiceRequest.findById(doc._id)
    .populate({ path: 'student', select: 'registrationNo department year user', populate: { path: 'user', select: 'name email' } })
    .lean();

  return res.status(201).json({
    success: true,
    message: 'Service request submitted successfully',
    data: formatServiceRequest(populated),
  });
});

const updateServiceRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid service request ID.' });
  if (!isPlainObject(req.body)) return res.status(400).json({ success: false, message: 'Invalid request body.' });

  const errors = checkAllowedKeys(req.body, new Set(['status', 'adminNote']));
  const updates = {};

  if (req.body.status !== undefined) {
    if (!SERVICE_STATUSES.has(req.body.status)) errors.status = 'Invalid service request status';
    else updates.status = req.body.status;
  }
  if (req.body.adminNote !== undefined) {
    const note = validateStringField(req.body.adminNote, 'Admin note', 0, 400);
    if (note.error) errors.adminNote = note.error;
    else updates.adminNote = note.value;
  }
  if (Object.keys(updates).length === 0 && Object.keys(errors).length === 0) {
    errors.body = 'Provide status or adminNote to update';
  }
  if (Object.keys(errors).length > 0) return res.status(400).json({ success: false, message: 'Validation failed', errors });

  updates.reviewedBy = req.user._id;
  updates.updatedAt = new Date();

  const updated = await ServiceRequest.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true })
    .populate({ path: 'student', select: 'registrationNo department year user', populate: { path: 'user', select: 'name email' } })
    .lean();

  if (!updated) return res.status(404).json({ success: false, message: 'Service request not found.' });
  invalidateAdminStatsCache();

  return res.status(200).json({
    success: true,
    message: 'Service request updated successfully',
    data: formatServiceRequest(updated),
  });
});

const deleteServiceRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid service request ID.' });

  const doc = await ServiceRequest.findById(id).lean();
  if (!doc) return res.status(404).json({ success: false, message: 'Service request not found.' });

  if (req.user.role === 'student') {
    const stu = await resolveStudentForUser(req.user._id);
    if (String(doc.student) !== String(stu._id)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    if (doc.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Only pending requests can be cancelled.' });
    }
  }

  await ServiceRequest.deleteOne({ _id: id });
  invalidateAdminStatsCache();
  return res.status(200).json({ success: true, message: 'Service request cancelled', data: { id } });
});

/* ============================================================================
 * 3. ACADEMIC & CAMPUS CALENDAR
 * ========================================================================== */

function formatCalendarItem(doc) {
  return {
    id: doc._id,
    title: doc.title,
    date: doc.date,
    endDate: doc.endDate || null,
    category: doc.category,
    location: doc.location || '',
    description: doc.description || '',
    createdAt: doc.createdAt,
  };
}

const getCalendarItems = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.category) {
    if (!CALENDAR_CATEGORIES.has(req.query.category)) {
      return res.status(400).json({ success: false, message: 'Invalid calendar category.' });
    }
    filter.category = req.query.category;
  }

  if (req.query.month) {
    if (!/^\d{4}-\d{2}$/.test(req.query.month)) {
      return res.status(400).json({ success: false, message: 'Month filter must follow YYYY-MM format.' });
    }
    const [yr, mo] = req.query.month.split('-').map((v) => Number.parseInt(v, 10));
    const start = new Date(Date.UTC(yr, mo - 1, 1, 0, 0, 0));
    const end = new Date(Date.UTC(yr, mo, 1, 0, 0, 0));
    filter.date = { $gte: start, $lt: end };
  }

  const { errors: pagingErrors, skip, limit } = resolveCampusQueryPaging(req.query);
  if (pagingErrors) return res.status(400).json({ success: false, message: 'Validation failed', errors: pagingErrors });
  const docs = await CalendarItem.find(filter).sort({ date: 1, createdAt: 1 }).skip(skip).limit(limit).lean();
  return res.status(200).json({
    success: true,
    message: 'Calendar items fetched successfully',
    data: { items: docs.map(formatCalendarItem) },
  });
});

function validateCalendarPayload(body, isUpdate = false) {
  if (!isPlainObject(body)) return { errors: { body: 'Invalid request body' }, clean: null };
  const allowed = new Set(['title', 'date', 'endDate', 'category', 'location', 'description']);
  const errors = checkAllowedKeys(body, allowed);
  const clean = {};

  if (!isUpdate || body.title !== undefined) {
    const t = validateStringField(body.title, 'Title', 2, 100);
    if (t.error) errors.title = t.error;
    else clean.title = t.value;
  }
  if (!isUpdate || body.date !== undefined) {
    const d = parseDateField(body.date, 'Date');
    if (d.error) errors.date = d.error;
    else clean.date = d.value;
  }
  if (body.endDate !== undefined) {
    if (body.endDate === null || body.endDate === '') clean.endDate = null;
    else {
      const ed = parseDateField(body.endDate, 'End date');
      if (ed.error) errors.endDate = ed.error;
      else clean.endDate = ed.value;
    }
  }
  if (body.category !== undefined) {
    if (!CALENDAR_CATEGORIES.has(body.category)) errors.category = 'Invalid calendar category';
    else clean.category = body.category;
  }
  if (body.location !== undefined) {
    const loc = validateStringField(body.location, 'Location', 0, 80);
    if (loc.error) errors.location = loc.error;
    else clean.location = loc.value;
  }
  if (body.description !== undefined) {
    const desc = validateStringField(body.description, 'Description', 0, 400);
    if (desc.error) errors.description = desc.error;
    else clean.description = desc.value;
  }
  if (clean.date && clean.endDate && clean.endDate < clean.date) {
    errors.endDate = 'End date must be on or after the start date';
  }
  return Object.keys(errors).length > 0 ? { errors, clean: null } : { errors: null, clean };
}

const createCalendarItem = asyncHandler(async (req, res) => {
  const { errors, clean } = validateCalendarPayload(req.body, false);
  if (errors) return res.status(400).json({ success: false, message: 'Validation failed', errors });

  const doc = await CalendarItem.create({ ...clean, createdBy: req.user._id });
  return res.status(201).json({
    success: true,
    message: 'Calendar entry created successfully',
    data: formatCalendarItem(doc),
  });
});

const updateCalendarItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid calendar item ID.' });

  const { errors, clean } = validateCalendarPayload(req.body, true);
  if (errors) return res.status(400).json({ success: false, message: 'Validation failed', errors });

  const doc = await CalendarItem.findByIdAndUpdate(id, { $set: clean }, { new: true, runValidators: true }).lean();
  if (!doc) return res.status(404).json({ success: false, message: 'Calendar item not found.' });

  return res.status(200).json({
    success: true,
    message: 'Calendar entry updated successfully',
    data: formatCalendarItem(doc),
  });
});

const deleteCalendarItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid calendar item ID.' });

  const deleted = await CalendarItem.findByIdAndDelete(id).select('_id').lean();
  if (!deleted) return res.status(404).json({ success: false, message: 'Calendar item not found.' });

  return res.status(200).json({ success: true, message: 'Calendar entry deleted', data: { id } });
});

/* ============================================================================
 * 4. CAMPUS EVENTS & STUDENT REGISTRATIONS
 * ========================================================================== */

function formatEvent(doc, studentIdStr = null, includeRegs = false) {
  const regs = Array.isArray(doc.registrations) ? doc.registrations : [];
  const registeredCount = regs.length;
  const maxSeats = Number(doc.maxSeats) || 100;
  const isRegistered = studentIdStr ? regs.some((r) => String(r.student?._id || r.student) === studentIdStr) : false;

  const out = {
    id: doc._id,
    title: doc.title,
    category: doc.category,
    eventDate: doc.eventDate,
    timeSlot: doc.timeSlot || '10:00 AM',
    venue: doc.venue,
    organizer: doc.organizer || 'SIMS Campus Committee',
    description: doc.description || '',
    maxSeats,
    registeredCount,
    seatsLeft: Math.max(0, maxSeats - registeredCount),
    isOpen: Boolean(doc.isOpen),
    isRegistered,
    ticketCode: isRegistered ? `SIMS-EVT-${String(doc._id).slice(-5).toUpperCase()}` : null,
    createdAt: doc.createdAt,
  };

  if (includeRegs) {
    out.registrations = regs.map((r) => ({
      ...formatStudentRef(r.student),
      registeredAt: r.registeredAt,
    }));
  }
  return out;
}

const getEvents = asyncHandler(async (req, res) => {
  let studentIdStr = null;
  if (req.user.role === 'student') {
    const stu = await resolveStudentForUser(req.user._id);
    studentIdStr = String(stu._id);
  }
  const includeRegs = req.user.role === 'admin' && req.query.includeRegistrations === 'true';

  const { errors: pagingErrors, skip, limit } = resolveCampusQueryPaging(req.query);
  if (pagingErrors) return res.status(400).json({ success: false, message: 'Validation failed', errors: pagingErrors });
  let q = CampusEvent.find({}).sort({ eventDate: 1, createdAt: -1 }).skip(skip).limit(limit);
  if (includeRegs) {
    q = q.populate({
      path: 'registrations.student',
      select: 'registrationNo department year user',
      populate: { path: 'user', select: 'name email' },
    });
  }
  const docs = await q.lean();

  return res.status(200).json({
    success: true,
    message: 'Campus events fetched successfully',
    data: { items: docs.map((d) => formatEvent(d, studentIdStr, includeRegs)) },
  });
});

function validateEventPayload(body, isUpdate = false) {
  if (!isPlainObject(body)) return { errors: { body: 'Invalid request body' }, clean: null };
  const allowed = new Set(['title', 'category', 'eventDate', 'timeSlot', 'venue', 'organizer', 'description', 'maxSeats', 'isOpen']);
  const errors = checkAllowedKeys(body, allowed);
  const clean = {};

  if (!isUpdate || body.title !== undefined) {
    const t = validateStringField(body.title, 'Title', 3, 120);
    if (t.error) errors.title = t.error;
    else clean.title = t.value;
  }
  if (body.category !== undefined) {
    if (!EVENT_CATEGORIES.has(body.category)) errors.category = 'Invalid event category';
    else clean.category = body.category;
  }
  if (!isUpdate || body.eventDate !== undefined) {
    const d = parseDateField(body.eventDate, 'Event date');
    if (d.error) errors.eventDate = d.error;
    else clean.eventDate = d.value;
  }
  if (body.timeSlot !== undefined) {
    const ts = validateStringField(body.timeSlot, 'Time slot', 0, 40);
    if (ts.error) errors.timeSlot = ts.error;
    else clean.timeSlot = ts.value;
  }
  if (!isUpdate || body.venue !== undefined) {
    const vn = validateStringField(body.venue, 'Venue', 2, 100);
    if (vn.error) errors.venue = vn.error;
    else clean.venue = vn.value;
  }
  if (body.organizer !== undefined) {
    const org = validateStringField(body.organizer, 'Organizer', 0, 80);
    if (org.error) errors.organizer = org.error;
    else clean.organizer = org.value;
  }
  if (body.description !== undefined) {
    const desc = validateStringField(body.description, 'Description', 0, 600);
    if (desc.error) errors.description = desc.error;
    else clean.description = desc.value;
  }
  if (body.maxSeats !== undefined) {
    const ms = parseNumberField(body.maxSeats, 'Max seats', { min: 1, max: 5000, integer: true });
    if (ms.error) errors.maxSeats = ms.error;
    else clean.maxSeats = ms.value;
  }
  if (body.isOpen !== undefined) {
    if (typeof body.isOpen !== 'boolean') errors.isOpen = 'isOpen must be a boolean';
    else clean.isOpen = body.isOpen;
  }

  return Object.keys(errors).length > 0 ? { errors, clean: null } : { errors: null, clean };
}

const createEvent = asyncHandler(async (req, res) => {
  const { errors, clean } = validateEventPayload(req.body, false);
  if (errors) return res.status(400).json({ success: false, message: 'Validation failed', errors });

  const doc = await CampusEvent.create({ ...clean, createdBy: req.user._id });
  invalidateAdminStatsCache();
  return res.status(201).json({
    success: true,
    message: 'Campus event created successfully',
    data: formatEvent(doc, null, true),
  });
});

const updateEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid event ID.' });

  const { errors, clean } = validateEventPayload(req.body, true);
  if (errors) return res.status(400).json({ success: false, message: 'Validation failed', errors });

  const existing = await CampusEvent.findById(id);
  if (!existing) return res.status(404).json({ success: false, message: 'Event not found.' });

  if (clean.maxSeats !== undefined && clean.maxSeats < (existing.registrations ? existing.registrations.length : 0)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: { maxSeats: `Maximum seats cannot be less than registered attendees (${existing.registrations.length})` },
    });
  }

  Object.assign(existing, clean);
  await existing.save();

  const doc = await CampusEvent.findById(existing._id)
    .populate({
      path: 'registrations.student',
      select: 'registrationNo department year user',
      populate: { path: 'user', select: 'name email' },
    })
    .lean();
  invalidateAdminStatsCache();

  return res.status(200).json({
    success: true,
    message: 'Event updated successfully',
    data: formatEvent(doc, null, true),
  });
});

const deleteEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid event ID.' });

  const deleted = await CampusEvent.findByIdAndDelete(id).select('_id').lean();
  if (!deleted) return res.status(404).json({ success: false, message: 'Event not found.' });
  invalidateAdminStatsCache();

  return res.status(200).json({ success: true, message: 'Event deleted successfully', data: { id } });
});

const registerForEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid event ID.' });

  const stu = await resolveStudentForUser(req.user._id);
  const stuIdStr = String(stu._id);

  // Atomic check for open event, not already registered, and seat capacity remaining
  const updated = await CampusEvent.findOneAndUpdate(
    {
      _id: id,
      isOpen: true,
      'registrations.student': { $ne: stu._id },
      $expr: { $lt: [{ $size: '$registrations' }, '$maxSeats'] },
    },
    { $push: { registrations: { student: stu._id, registeredAt: new Date() } } },
    { new: true }
  ).lean();

  if (!updated) {
    const existing = await CampusEvent.findById(id).select('isOpen maxSeats registrations').lean();
    if (!existing) return res.status(404).json({ success: false, message: 'Event not found.' });
    if (!existing.isOpen) return res.status(400).json({ success: false, message: 'Registration for this event is closed.' });
    if ((existing.registrations || []).some((r) => String(r.student) === stuIdStr)) {
      return res.status(409).json({ success: false, message: 'You are already registered for this event.' });
    }
    return res.status(409).json({ success: false, message: 'No seats remaining for this event.' });
  }

  return res.status(200).json({
    success: true,
    message: 'Successfully registered for event',
    data: formatEvent(updated, stuIdStr, false),
  });
});

const cancelEventRegistration = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid event ID.' });

  const stu = await resolveStudentForUser(req.user._id);
  const stuIdStr = String(stu._id);

  const updated = await CampusEvent.findOneAndUpdate(
    { _id: id, 'registrations.student': stu._id },
    { $pull: { registrations: { student: stu._id } } },
    { new: true }
  ).lean();

  if (!updated) {
    const exists = await CampusEvent.exists({ _id: id });
    if (!exists) return res.status(404).json({ success: false, message: 'Event not found.' });
    return res.status(400).json({ success: false, message: 'You are not registered for this event.' });
  }

  return res.status(200).json({
    success: true,
    message: 'Event registration cancelled',
    data: formatEvent(updated, stuIdStr, false),
  });
});

/* ============================================================================
 * 5. CONTACT MENTORS (DIRECTORY + STUDENT INQUIRIES)
 * ========================================================================== */

function formatMentor(doc) {
  const populatedUser = doc.user && typeof doc.user === 'object' && doc.user._id ? doc.user : null;
  return {
    id: doc._id,
    userId: populatedUser ? populatedUser._id : (doc.user || null),
    isFaculty: Boolean(doc.user),
    hasPhoto: Boolean(populatedUser?.hasPhoto),
    name: doc.name,
    email: doc.email,
    department: doc.department,
    designation: doc.designation || 'Faculty Advisor',
    officeHours: doc.officeHours || '',
    officeRoom: doc.officeRoom || '',
    specialization: doc.specialization || '',
    isActive: Boolean(doc.isActive),
    createdAt: doc.createdAt,
  };
}

/**
 * Ensure every faculty user has a linked Mentor record (links existing matching email or creates one).
 */
async function syncFacultyMentorForUser(userDoc, overrides = {}) {
  if (!userDoc || !userDoc._id) return null;
  const userId = userDoc._id;

  let existing = await Mentor.findOne({ user: userId }).lean();
  if (!existing && userDoc.email) {
    existing = await Mentor.findOneAndUpdate(
      { email: String(userDoc.email).toLowerCase(), user: null },
      { $set: { user: userId, name: userDoc.name, isActive: Boolean(userDoc.isActive) } },
      { new: true }
    ).lean();
  }
  if (existing) {
    const syncPatch = {};
    if (existing.name !== userDoc.name) syncPatch.name = userDoc.name;
    if (userDoc.email && existing.email !== String(userDoc.email).toLowerCase()) syncPatch.email = String(userDoc.email).toLowerCase();
    if (overrides.department && existing.department === 'Academic Faculty') syncPatch.department = overrides.department;
    if (overrides.designation) syncPatch.designation = overrides.designation;
    if (overrides.officeRoom) syncPatch.officeRoom = overrides.officeRoom;
    if (overrides.officeHours) syncPatch.officeHours = overrides.officeHours;
    if (overrides.specialization !== undefined) syncPatch.specialization = overrides.specialization;
    if (typeof overrides.isActive === 'boolean') syncPatch.isActive = overrides.isActive;
    if (Object.keys(syncPatch).length > 0) {
      return Mentor.findByIdAndUpdate(existing._id, { $set: syncPatch }, { new: true }).lean();
    }
    return existing;
  }

  try {
    const created = await Mentor.create({
      user: userId,
      name: userDoc.name,
      email: String(userDoc.email).toLowerCase(),
      department: overrides.department || 'Academic Faculty',
      designation: overrides.designation || 'Faculty Mentor',
      officeRoom: overrides.officeRoom || 'Faculty Block',
      officeHours: overrides.officeHours || 'Mon – Fri · 2:00 PM – 4:00 PM',
      specialization: overrides.specialization || 'Academic advising & student mentorship',
      isActive: Boolean(userDoc.isActive),
      createdBy: userId,
    });
    return created.toObject();
  } catch (err) {
    if (err && err.code === 11000) {
      return Mentor.findOne({ user: userId }).lean();
    }
    throw err;
  }
}

function formatInquiry(doc) {
  const stu = formatStudentRef(doc.student);
  const m = doc.mentor && typeof doc.mentor === 'object' ? doc.mentor : null;
  return {
    id: doc._id,
    ...stu,
    mentorId: m?._id || doc.mentor,
    mentorName: m?.name || 'Mentor',
    mentorEmail: m?.email || '',
    mentorDepartment: m?.department || '',
    subject: doc.subject,
    message: doc.message,
    status: doc.status,
    reply: doc.reply || '',
    repliedAt: doc.repliedAt || null,
    createdAt: doc.createdAt,
  };
}

const getMentors = asyncHandler(async (req, res) => {
  const showAll = req.user.role === 'admin' && req.query.all === 'true';
  const filter = showAll ? {} : { isActive: true };
  const { errors: pagingErrors, skip, limit } = resolveCampusQueryPaging(req.query);
  if (pagingErrors) return res.status(400).json({ success: false, message: 'Validation failed', errors: pagingErrors });
  const docs = await Mentor.find(filter)
    .populate({ path: 'user', select: 'hasPhoto' })
    .sort({ isActive: -1, name: 1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return res.status(200).json({
    success: true,
    message: 'Mentors fetched successfully',
    data: { items: docs.map(formatMentor) },
  });
});

const getMyMentorProfile = asyncHandler(async (req, res) => {
  const mentor = await Mentor.findOne({ user: req.user._id }).lean();
  if (!mentor) {
    return res.status(200).json({
      success: true,
      message: 'Mentor profile fetched successfully',
      data: {
        id: null,
        userId: req.user._id,
        name: req.user.name,
        email: req.user.email,
        department: 'Academic Faculty',
        designation: 'Faculty Mentor',
        officeRoom: 'Faculty Block',
        officeHours: 'Mon – Fri · 2:00 PM – 4:00 PM',
        specialization: 'Academic advising & student mentorship',
        isActive: Boolean(req.user.isActive),
        hasPhoto: Boolean(req.user.hasPhoto),
        isFaculty: true,
        createdAt: req.user.createdAt,
      },
    });
  }
  return res.status(200).json({
    success: true,
    message: 'Mentor profile fetched successfully',
    data: formatMentor({ ...mentor, user: { _id: req.user._id, hasPhoto: req.user.hasPhoto } }),
  });
});

const updateMyMentorProfile = asyncHandler(async (req, res) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({ success: false, message: 'Invalid request body.' });
  }
  const allowed = new Set(['department', 'designation', 'officeHours', 'officeRoom', 'specialization', 'isActive']);
  const errors = checkAllowedKeys(req.body, allowed);
  const updates = {};

  if (req.body.department !== undefined) {
    const dp = validateDepartment(req.body.department);
    if (dp.error) errors.department = dp.error;
    else updates.department = dp.value;
  }
  if (req.body.designation !== undefined) {
    const dsg = validateStringField(req.body.designation, 'Designation', 1, 80);
    if (dsg.error) errors.designation = dsg.error;
    else updates.designation = dsg.value;
  }
  if (req.body.officeHours !== undefined) {
    const oh = validateStringField(req.body.officeHours, 'Office hours', 0, 80);
    if (oh.error) errors.officeHours = oh.error;
    else updates.officeHours = oh.value;
  }
  if (req.body.officeRoom !== undefined) {
    const or = validateStringField(req.body.officeRoom, 'Office room', 0, 60);
    if (or.error) errors.officeRoom = or.error;
    else updates.officeRoom = or.value;
  }
  if (req.body.specialization !== undefined) {
    const sp = validateStringField(req.body.specialization, 'Specialization', 0, 140);
    if (sp.error) errors.specialization = sp.error;
    else updates.specialization = sp.value;
  }
  if (req.body.isActive !== undefined) {
    if (typeof req.body.isActive !== 'boolean') errors.isActive = 'isActive must be a boolean';
    else updates.isActive = req.body.isActive;
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const mentor = await syncFacultyMentorForUser(req.user, updates);
  invalidateAdminStatsCache();
  return res.status(200).json({
    success: true,
    message: 'Mentor profile updated successfully',
    data: formatMentor(mentor),
  });
});

function validateMentorPayload(body, isUpdate = false) {
  if (!isPlainObject(body)) return { errors: { body: 'Invalid request body' }, clean: null };
  const allowed = new Set(['name', 'email', 'department', 'designation', 'officeHours', 'officeRoom', 'specialization', 'isActive']);
  const errors = checkAllowedKeys(body, allowed);
  const clean = {};

  if (!isUpdate || body.name !== undefined) {
    const n = validateName(body.name);
    if (n.error) errors.name = n.error;
    else clean.name = n.value;
  }
  if (!isUpdate || body.email !== undefined) {
    const em = validateEmail(body.email);
    if (em.error) errors.email = em.error;
    else clean.email = em.value;
  }
  if (!isUpdate || body.department !== undefined) {
    const dp = validateDepartment(body.department);
    if (dp.error) errors.department = dp.error;
    else clean.department = dp.value;
  }
  if (body.designation !== undefined) {
    const dsg = validateStringField(body.designation, 'Designation', 0, 80);
    if (dsg.error) errors.designation = dsg.error;
    else clean.designation = dsg.value;
  }
  if (body.officeHours !== undefined) {
    const oh = validateStringField(body.officeHours, 'Office hours', 0, 80);
    if (oh.error) errors.officeHours = oh.error;
    else clean.officeHours = oh.value;
  }
  if (body.officeRoom !== undefined) {
    const or = validateStringField(body.officeRoom, 'Office room', 0, 60);
    if (or.error) errors.officeRoom = or.error;
    else clean.officeRoom = or.value;
  }
  if (body.specialization !== undefined) {
    const sp = validateStringField(body.specialization, 'Specialization', 0, 140);
    if (sp.error) errors.specialization = sp.error;
    else clean.specialization = sp.value;
  }
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') errors.isActive = 'isActive must be a boolean';
    else clean.isActive = body.isActive;
  }

  return Object.keys(errors).length > 0 ? { errors, clean: null } : { errors: null, clean };
}

const createMentor = asyncHandler(async (req, res) => {
  const { errors, clean } = validateMentorPayload(req.body, false);
  if (errors) return res.status(400).json({ success: false, message: 'Validation failed', errors });

  const doc = await Mentor.create({ ...clean, createdBy: req.user._id });
  invalidateAdminStatsCache();
  return res.status(201).json({
    success: true,
    message: 'Mentor added successfully',
    data: formatMentor(doc),
  });
});

const updateMentor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid mentor ID.' });

  const { errors, clean } = validateMentorPayload(req.body, true);
  if (errors) return res.status(400).json({ success: false, message: 'Validation failed', errors });

  const doc = await Mentor.findByIdAndUpdate(id, { $set: clean }, { new: true, runValidators: true }).lean();
  if (!doc) return res.status(404).json({ success: false, message: 'Mentor not found.' });
  invalidateAdminStatsCache();

  return res.status(200).json({
    success: true,
    message: 'Mentor updated successfully',
    data: formatMentor(doc),
  });
});

const deleteMentor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid mentor ID.' });

  const deleted = await Mentor.findByIdAndDelete(id).select('_id').lean();
  if (!deleted) return res.status(404).json({ success: false, message: 'Mentor not found.' });

  await MentorInquiry.deleteMany({ mentor: id });
  invalidateAdminStatsCache();
  return res.status(200).json({ success: true, message: 'Mentor removed successfully', data: { id } });
});

const getMentorInquiries = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'student') {
    const stu = await resolveStudentForUser(req.user._id);
    filter.student = stu._id;
  } else if (req.user.role === 'faculty') {
    const myMentor = await Mentor.findOne({ user: req.user._id }).select('_id').lean();
    if (!myMentor) {
      return res.status(200).json({
        success: true,
        message: 'Mentor inquiries fetched successfully',
        data: { items: [] },
      });
    }
    filter.mentor = myMentor._id;
  }
  if (req.query.status !== undefined && req.query.status !== '') {
    if (!['open', 'replied', 'resolved'].includes(req.query.status)) {
      return res.status(400).json({ success: false, message: 'Invalid inquiry status filter.' });
    }
    filter.status = req.query.status;
  }

  const { errors: pagingErrors, skip, limit } = resolveCampusQueryPaging(req.query);
  if (pagingErrors) return res.status(400).json({ success: false, message: 'Validation failed', errors: pagingErrors });
  const docs = await MentorInquiry.find(filter)
    .populate('mentor', 'name email department designation')
    .populate({ path: 'student', select: 'registrationNo department year user', populate: { path: 'user', select: 'name email' } })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return res.status(200).json({
    success: true,
    message: 'Mentor inquiries fetched successfully',
    data: { items: docs.map(formatInquiry) },
  });
});

const createMentorInquiry = asyncHandler(async (req, res) => {
  if (!isPlainObject(req.body)) return res.status(400).json({ success: false, message: 'Invalid request body.' });
  const errors = checkAllowedKeys(req.body, new Set(['mentorId', 'subject', 'message']));
  const clean = {};

  if (!req.body.mentorId || !mongoose.isValidObjectId(req.body.mentorId)) errors.mentorId = 'Valid mentorId is required';
  else clean.mentor = req.body.mentorId;

  const subj = validateStringField(req.body.subject, 'Subject', 3, 120);
  if (subj.error) errors.subject = subj.error;
  else clean.subject = subj.value;

  const msg = validateStringField(req.body.message, 'Message', 5, 800);
  if (msg.error) errors.message = msg.error;
  else clean.message = msg.value;

  if (Object.keys(errors).length > 0) return res.status(400).json({ success: false, message: 'Validation failed', errors });

  const mentor = await Mentor.findOne({ _id: clean.mentor, isActive: true }).select('_id').lean();
  if (!mentor) return res.status(404).json({ success: false, message: 'Selected mentor was not found.' });

  const stu = await resolveStudentForUser(req.user._id);
  const created = await MentorInquiry.create({ ...clean, student: stu._id });
  invalidateAdminStatsCache();
  const populated = await MentorInquiry.findById(created._id)
    .populate('mentor', 'name email department designation')
    .populate({ path: 'student', select: 'registrationNo department year user', populate: { path: 'user', select: 'name email' } })
    .lean();

  return res.status(201).json({
    success: true,
    message: 'Message sent to mentor successfully',
    data: formatInquiry(populated),
  });
});

const updateMentorInquiry = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid inquiry ID.' });
  if (!isPlainObject(req.body)) return res.status(400).json({ success: false, message: 'Invalid request body.' });

  const errors = checkAllowedKeys(req.body, new Set(['status', 'reply']));
  const updates = {};

  if (req.body.status !== undefined) {
    if (!['open', 'replied', 'resolved'].includes(req.body.status)) errors.status = 'Invalid inquiry status';
    else updates.status = req.body.status;
  }
  if (req.body.reply !== undefined) {
    const r = validateStringField(req.body.reply, 'Reply', 0, 800);
    if (r.error) errors.reply = r.error;
    else {
      updates.reply = r.value;
      if (r.value) {
        updates.repliedAt = new Date();
        updates.repliedBy = req.user._id;
        if (!updates.status) updates.status = 'replied';
      }
    }
  }
  if (Object.keys(updates).length === 0 && Object.keys(errors).length === 0) {
    errors.body = 'Provide status or reply to update';
  }
  if (Object.keys(errors).length > 0) return res.status(400).json({ success: false, message: 'Validation failed', errors });

  const existingInq = await MentorInquiry.findById(id).select('mentor').lean();
  if (!existingInq) return res.status(404).json({ success: false, message: 'Inquiry not found.' });

  if (req.user.role === 'faculty') {
    const myMentor = await syncFacultyMentorForUser(req.user);
    if (String(existingInq.mentor) !== String(myMentor._id)) {
      return res.status(403).json({ success: false, message: 'You can only respond to inquiries addressed to you.' });
    }
  }

  const updated = await MentorInquiry.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true })
    .populate('mentor', 'name email department designation')
    .populate({ path: 'student', select: 'registrationNo department year user', populate: { path: 'user', select: 'name email' } })
    .lean();
  if (!updated) return res.status(404).json({ success: false, message: 'Inquiry not found.' });
  invalidateAdminStatsCache();

  return res.status(200).json({
    success: true,
    message: 'Mentor inquiry updated',
    data: formatInquiry(updated),
  });
});

/* ============================================================================
 * 6. FEE & PAYMENTS
 * ========================================================================== */

function formatFee(doc) {
  const stu = formatStudentRef(doc.student);
  return {
    id: doc._id,
    ...stu,
    term: doc.term,
    category: doc.category,
    title: doc.title,
    amount: doc.amount,
    dueDate: doc.dueDate,
    status: doc.status,
    paymentMode: doc.paymentMode || '',
    paymentRef: doc.paymentRef || '',
    receiptNo: doc.receiptNo || '',
    paidAt: doc.paidAt || null,
    adminNote: doc.adminNote || '',
    createdAt: doc.createdAt,
  };
}

function summarizeFees(items) {
  let totalBilled = 0;
  let totalPaid = 0;
  let submittedAmount = 0;
  let balanceDue = 0;
  let submittedCount = 0;

  for (const f of items) {
    const amt = Number(f.amount) || 0;
    totalBilled += amt;
    if (f.status === 'paid') totalPaid += amt;
    else {
      balanceDue += amt;
      if (f.status === 'submitted') {
        submittedAmount += amt;
        submittedCount += 1;
      }
    }
  }
  return { totalBilled, totalPaid, submittedAmount, balanceDue, submittedCount, count: items.length };
}

const getFees = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'student') {
    const stu = await resolveStudentForUser(req.user._id);
    filter.student = stu._id;
  } else if (req.query.studentId) {
    if (!mongoose.isValidObjectId(req.query.studentId)) {
      return res.status(400).json({ success: false, message: 'Invalid studentId filter.' });
    }
    filter.student = req.query.studentId;
  }
  if (req.query.status) {
    if (!FEE_STATUSES.has(req.query.status)) {
      return res.status(400).json({ success: false, message: 'Invalid fee status filter.' });
    }
    filter.status = req.query.status;
  }

  const { errors: pagingErrors, skip, limit } = resolveCampusQueryPaging(req.query);
  if (pagingErrors) return res.status(400).json({ success: false, message: 'Validation failed', errors: pagingErrors });
  const docs = await FeeRecord.find(filter)
    .populate({ path: 'student', select: 'registrationNo department year user', populate: { path: 'user', select: 'name email' } })
    .sort({ dueDate: -1, createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const items = docs.map(formatFee);
  return res.status(200).json({
    success: true,
    message: 'Fee records fetched successfully',
    data: { items, summary: summarizeFees(items) },
  });
});

function validateFeePayload(body, isUpdate = false) {
  if (!isPlainObject(body)) return { errors: { body: 'Invalid request body' }, clean: null };
  const allowed = new Set(['studentId', 'term', 'category', 'title', 'amount', 'dueDate', 'status', 'paymentMode', 'paymentRef', 'adminNote']);
  const errors = checkAllowedKeys(body, allowed);
  const clean = {};

  if (!isUpdate) {
    if (!body.studentId || !mongoose.isValidObjectId(body.studentId)) errors.studentId = 'Valid studentId is required';
    else clean.student = body.studentId;
  }
  if (!isUpdate || body.term !== undefined) {
    const tr = validateStringField(body.term, 'Term', 2, 60);
    if (tr.error) errors.term = tr.error;
    else clean.term = tr.value;
  }
  if (body.category !== undefined) {
    if (!FEE_CATEGORIES.has(body.category)) errors.category = 'Invalid fee category';
    else clean.category = body.category;
  }
  if (!isUpdate || body.title !== undefined) {
    const t = validateStringField(body.title, 'Fee title', 2, 100);
    if (t.error) errors.title = t.error;
    else clean.title = t.value;
  }
  if (!isUpdate || body.amount !== undefined) {
    const amt = parseNumberField(body.amount, 'Amount', { min: 1, max: 10000000 });
    if (amt.error) errors.amount = amt.error;
    else clean.amount = Math.round(amt.value * 100) / 100;
  }
  if (!isUpdate || body.dueDate !== undefined) {
    const dd = parseDateField(body.dueDate, 'Due date');
    if (dd.error) errors.dueDate = dd.error;
    else clean.dueDate = dd.value;
  }
  if (body.status !== undefined) {
    if (!FEE_STATUSES.has(body.status)) errors.status = 'Invalid fee status';
    else clean.status = body.status;
  }
  if (body.paymentMode !== undefined) {
    const pm = validateStringField(body.paymentMode, 'Payment mode', 0, 40);
    if (pm.error) errors.paymentMode = pm.error;
    else clean.paymentMode = pm.value;
  }
  if (body.paymentRef !== undefined) {
    const pr = validateStringField(body.paymentRef, 'Payment reference', 0, 80);
    if (pr.error) errors.paymentRef = pr.error;
    else clean.paymentRef = pr.value;
  }
  if (body.adminNote !== undefined) {
    const an = validateStringField(body.adminNote, 'Admin note', 0, 250);
    if (an.error) errors.adminNote = an.error;
    else clean.adminNote = an.value;
  }

  return Object.keys(errors).length > 0 ? { errors, clean: null } : { errors: null, clean };
}

const createFee = asyncHandler(async (req, res) => {
  const { errors, clean } = validateFeePayload(req.body, false);
  if (errors) return res.status(400).json({ success: false, message: 'Validation failed', errors });

  const exists = await Student.exists({ _id: clean.student });
  if (!exists) return res.status(404).json({ success: false, message: 'Student not found.' });

  if (clean.status === 'paid') {
    clean.paidAt = new Date();
    clean.receiptNo = generateReceiptNo();
    if (!clean.paymentMode) clean.paymentMode = 'Admin Recorded';
  }

  const created = await FeeRecord.create({ ...clean, createdBy: req.user._id });
  invalidateAdminStatsCache();
  const populated = await FeeRecord.findById(created._id)
    .populate({ path: 'student', select: 'registrationNo department year user', populate: { path: 'user', select: 'name email' } })
    .lean();

  return res.status(201).json({
    success: true,
    message: 'Fee invoice created successfully',
    data: formatFee(populated),
  });
});

const updateFee = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid fee ID.' });

  const { errors, clean } = validateFeePayload(req.body, true);
  if (errors) return res.status(400).json({ success: false, message: 'Validation failed', errors });

  const existing = await FeeRecord.findById(id);
  if (!existing) return res.status(404).json({ success: false, message: 'Fee record not found.' });

  Object.assign(existing, clean);
  if (clean.status === 'paid') {
    if (!existing.paidAt) existing.paidAt = new Date();
    if (!existing.receiptNo) existing.receiptNo = generateReceiptNo();
    if (!existing.paymentMode) existing.paymentMode = 'Admin Recorded';
  } else if (clean.status && clean.status !== 'paid') {
    existing.paidAt = null;
    existing.receiptNo = '';
  }
  await existing.save();
  invalidateAdminStatsCache();

  const populated = await FeeRecord.findById(existing._id)
    .populate({ path: 'student', select: 'registrationNo department year user', populate: { path: 'user', select: 'name email' } })
    .lean();

  return res.status(200).json({
    success: true,
    message: 'Fee record updated successfully',
    data: formatFee(populated),
  });
});

const deleteFee = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid fee ID.' });

  const deleted = await FeeRecord.findByIdAndDelete(id).select('_id').lean();
  if (!deleted) return res.status(404).json({ success: false, message: 'Fee record not found.' });
  invalidateAdminStatsCache();

  return res.status(200).json({ success: true, message: 'Fee record deleted', data: { id } });
});

const submitFeePayment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid fee ID.' });
  if (!isPlainObject(req.body)) return res.status(400).json({ success: false, message: 'Invalid request body.' });

  const errors = checkAllowedKeys(req.body, new Set(['paymentMode', 'paymentRef']));
  if (!FEE_PAY_MODES.has(req.body.paymentMode) || req.body.paymentMode === 'Admin Recorded') {
    errors.paymentMode = 'Choose UPI, NetBanking, Card, or Bank Challan';
  }
  const refCheck = validateStringField(req.body.paymentRef, 'Payment reference', 3, 80);
  if (refCheck.error) errors.paymentRef = refCheck.error;
  if (Object.keys(errors).length > 0) return res.status(400).json({ success: false, message: 'Validation failed', errors });

  const stu = await resolveStudentForUser(req.user._id);
  const fee = await FeeRecord.findById(id);
  if (!fee) return res.status(404).json({ success: false, message: 'Fee record not found.' });
  if (String(fee.student) !== String(stu._id)) {
    return res.status(403).json({ success: false, message: 'Access denied.' });
  }
  if (fee.status === 'paid') {
    return res.status(400).json({ success: false, message: 'This fee invoice is already marked as paid.' });
  }

  fee.status = 'submitted';
  fee.paymentMode = req.body.paymentMode;
  fee.paymentRef = refCheck.value;
  await fee.save();
  invalidateAdminStatsCache();

  const populated = await FeeRecord.findById(fee._id)
    .populate({ path: 'student', select: 'registrationNo department year user', populate: { path: 'user', select: 'name email' } })
    .lean();

  return res.status(200).json({
    success: true,
    message: 'Payment reference submitted for verification',
    data: formatFee(populated),
  });
});

const getStudentCampusSnapshot = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  if (!mongoose.isValidObjectId(studentId)) {
    return res.status(400).json({ success: false, message: 'Invalid student ID format.' });
  }

  const [results, fees, openServices, eventRegs] = await Promise.all([
    Result.find({ student: studentId }).select('semester grade credits status').lean(),
    FeeRecord.find({ student: studentId }).select('amount status').lean(),
    ServiceRequest.countDocuments({ student: studentId, status: { $in: ['pending', 'in_review'] } }),
    CampusEvent.countDocuments({ 'registrations.student': studentId }),
  ]);

  const resSum = summarizeResults(results);
  const feeSum = summarizeFees(fees);

  return res.status(200).json({
    success: true,
    message: 'Student campus snapshot fetched',
    data: {
      cgpa: resSum.cgpa,
      totalResults: resSum.totalSubjects,
      feeBalanceDue: feeSum.balanceDue,
      feeTotalPaid: feeSum.totalPaid,
      pendingServices: openServices,
      registeredEvents: eventRegs,
    },
  });
});

module.exports = {
  cleanupStudentCampusData,
  syncFacultyMentorForUser,
  getResults,
  createResult,
  importResultsCsv,
  updateResult,
  deleteResult,
  getServices,
  createServiceRequest,
  updateServiceRequest,
  deleteServiceRequest,
  getCalendarItems,
  createCalendarItem,
  updateCalendarItem,
  deleteCalendarItem,
  getEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  registerForEvent,
  cancelEventRegistration,
  getMentors,
  getMyMentorProfile,
  updateMyMentorProfile,
  createMentor,
  updateMentor,
  deleteMentor,
  getMentorInquiries,
  createMentorInquiry,
  updateMentorInquiry,
  getFees,
  createFee,
  updateFee,
  deleteFee,
  submitFeePayment,
  getStudentCampusSnapshot,
};

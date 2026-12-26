/**
 * Handles role-scoped campus announcements CRUD (models/Announcement.js).
 * Filters visible notices by role and restricts Faculty edits to own posts.
 */
const mongoose = require('mongoose');
const Announcement = require('../models/Announcement');
const asyncHandler = require('../utils/asyncHandler');
const { isPlainObject, escapeRegex, parsePagination, invalidateAdminStatsCache } = require('../utils/helpers');

const ALLOWED_FIELDS = new Set(['title', 'body', 'audience', 'pinned']);
const ALL_AUDIENCES = new Set(['all', 'students', 'faculty']);
const FACULTY_AUDIENCES = new Set(['all', 'students']);

function formatAnnouncement(doc) {
  const authorObj = doc.author && doc.author._id ? doc.author : null;
  return {
    id: doc._id,
    title: doc.title,
    body: doc.body,
    audience: doc.audience,
    pinned: Boolean(doc.pinned),
    author: authorObj
      ? { id: authorObj._id, name: authorObj.name, role: authorObj.role }
      : { id: doc.author, name: 'Staff', role: 'admin' },
    createdAt: doc.createdAt,
  };
}

function validateAnnouncementPayload(body, { partial = false } = {}) {
  if (!isPlainObject(body)) {
    return { errors: { body: 'Invalid request body' }, clean: null };
  }

  const errors = {};
  const keys = Object.keys(body);
  for (const key of keys) {
    if (!ALLOWED_FIELDS.has(key)) errors[key] = `Unexpected field: ${key}`;
  }
  if (partial && keys.length === 0) {
    errors.body = 'Provide at least one field to update';
  }

  const clean = {};
  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string') {
      errors.title = 'Title must be a string';
    } else {
      const t = body.title.trim();
      if (t.length < 3 || t.length > 120) errors.title = 'Title must be between 3 and 120 characters';
      else clean.title = t;
    }
  }

  if (!partial || body.body !== undefined) {
    if (typeof body.body !== 'string') {
      errors.body = 'Announcement body must be a string';
    } else {
      const b = body.body.trim();
      if (b.length < 1 || b.length > 2000) {
        errors.body = 'Announcement body must be between 1 and 2000 characters';
      } else {
        clean.body = b;
      }
    }
  }

  if (body.audience !== undefined) {
    if (typeof body.audience !== 'string') {
      errors.audience = 'Audience must be a string';
    } else {
      const aud = body.audience.trim().toLowerCase();
      if (!ALL_AUDIENCES.has(aud)) errors.audience = 'Audience must be all, students, or faculty';
      else clean.audience = aud;
    }
  } else if (!partial) {
    clean.audience = 'all';
  }

  if (body.pinned !== undefined) {
    if (typeof body.pinned !== 'boolean') errors.pinned = 'Pinned must be a boolean';
    else clean.pinned = body.pinned;
  } else if (!partial) {
    clean.pinned = false;
  }

  return Object.keys(errors).length > 0 ? { errors, clean: null } : { errors: null, clean };
}

/**
 * GET /api/announcements
 * List announcements filtered by caller's role audience, pinned first then newest.
 */
const listAnnouncements = asyncHandler(async (req, res) => {
  const errors = {};
  const conditions = [];

  if (req.user.role === 'student') {
    conditions.push({ audience: { $in: ['all', 'students'] } });
  } else if (req.user.role === 'faculty') {
    // Faculty can view all/faculty notices plus any students-only notice they authored
    conditions.push({ $or: [{ audience: { $in: ['all', 'faculty'] } }, { author: req.user._id }] });
  } else if (req.query.audience !== undefined && req.query.audience !== '') {
    if (typeof req.query.audience !== 'string') {
      errors.audience = 'Audience filter must be a string';
    } else {
      const aud = req.query.audience.trim().toLowerCase();
      if (!ALL_AUDIENCES.has(aud)) errors.audience = 'Audience must be all, students, or faculty';
      else conditions.push({ audience: aud });
    }
  }

  if (req.query.search !== undefined && req.query.search !== '') {
    if (typeof req.query.search !== 'string') {
      errors.search = 'Search must be a string';
    } else {
      const trimmed = req.query.search.trim();
      if (trimmed.length > 100) {
        errors.search = 'Search cannot exceed 100 characters';
      } else if (trimmed.length > 0) {
        const pattern = new RegExp(escapeRegex(trimmed), 'i');
        conditions.push({ $or: [{ title: pattern }, { body: pattern }] });
      }
    }
  }

  const filter = conditions.length === 1 ? conditions[0] : (conditions.length > 1 ? { $and: conditions } : {});

  const { page, limit } = parsePagination(req.query, 10, 100, errors);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Invalid query parameters', errors });
  }

  const [docs, total] = await Promise.all([
    Announcement.find(filter)
      .populate('author', 'name role')
      .sort({ pinned: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Announcement.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Announcements fetched successfully',
    data: { items: docs.map(formatAnnouncement), page, limit, total },
  });
});

/**
 * POST /api/announcements
 * Admin or faculty creates an announcement (faculty restricted to 'all' or 'students').
 */
const createAnnouncement = asyncHandler(async (req, res) => {
  const { errors, clean } = validateAnnouncementPayload(req.body, { partial: false });
  if (errors) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  if (req.user.role === 'faculty' && !FACULTY_AUDIENCES.has(clean.audience)) {
    return res.status(403).json({
      success: false,
      message: 'Faculty can only post announcements for all or students.',
      errors: { audience: 'Faculty cannot target faculty-only announcements' },
    });
  }

  const created = await Announcement.create({ ...clean, author: req.user._id });
  invalidateAdminStatsCache();
  const doc = created.toObject();
  doc.author = { _id: req.user._id, name: req.user.name, role: req.user.role };

  return res.status(201).json({
    success: true,
    message: 'Announcement created successfully',
    data: formatAnnouncement(doc),
  });
});

/**
 * PUT /api/announcements/:id
 * Admin may edit any announcement; faculty may edit only their own.
 */
const updateAnnouncement = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid announcement ID format.' });
  }

  const { errors, clean } = validateAnnouncementPayload(req.body, { partial: true });
  if (errors) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const existing = await Announcement.findById(id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Announcement not found.' });
  }

  if (req.user.role === 'faculty' && existing.author.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'You can only edit announcements you created.',
    });
  }

  if (req.user.role === 'faculty' && clean.audience && !FACULTY_AUDIENCES.has(clean.audience)) {
    return res.status(403).json({
      success: false,
      message: 'Faculty can only post announcements for all or students.',
      errors: { audience: 'Faculty cannot target faculty-only announcements' },
    });
  }

  Object.assign(existing, clean);
  await existing.save();
  await existing.populate('author', 'name role');

  return res.status(200).json({
    success: true,
    message: 'Announcement updated successfully',
    data: formatAnnouncement(existing),
  });
});

/**
 * DELETE /api/announcements/:id
 * Admin may delete any announcement; faculty may delete only their own.
 */
const deleteAnnouncement = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid announcement ID format.' });
  }

  const existing = await Announcement.findById(id).select('author').lean();
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Announcement not found.' });
  }

  if (req.user.role === 'faculty' && existing.author.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'You can only delete announcements you created.',
    });
  }

  await Announcement.deleteOne({ _id: existing._id });
  invalidateAdminStatsCache();

  return res.status(200).json({
    success: true,
    message: 'Announcement deleted successfully',
    data: { deletedId: id },
  });
});

module.exports = {
  listAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
};

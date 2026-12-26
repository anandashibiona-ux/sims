/**
 * Manages Admin Campus Showcase background covers (max 12), Partner Showcase marquee config,
 * protected showcase image streaming, and user profile cover selection (User.coverImage).
 */
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const CampusImage = require('../models/CampusImage');
const ShowcaseConfig = require('../models/ShowcaseConfig');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { isPlainObject, hasValidImageMagicBytes } = require('../utils/helpers');
const { resolveShowcaseUploadDir } = require('../middleware/uploadMiddleware');

async function resolveActiveCoverId(coverImageId) {
  if (!coverImageId || !mongoose.isValidObjectId(coverImageId)) return null;
  const exists = await CampusImage.exists({ _id: coverImageId, isActive: true });
  return exists ? coverImageId : null;
}

const MAX_SHOWCASE_IMAGES = 12;
const PARTNER_KEY = 'student_marquee';
const ALLOWED_PARTNER_FIELDS = new Set(['enabled', 'heading', 'subheading', 'speedSec', 'items']);
const ALLOWED_ITEM_FIELDS = new Set(['name', 'category', 'accent']);
const ALLOWED_ACCENTS = ['teal', 'coral', 'sun', 'sky', 'violet', 'lime', 'slate'];
const ALLOWED_ACCENT_SET = new Set(ALLOWED_ACCENTS);

const DEFAULT_PARTNERS = {
  key: PARTNER_KEY,
  enabled: true,
  heading: 'Campus Hiring & Partner Network',
  subheading: 'Leading recruiters and technology partners hiring across SIMS campus drives',
  speedSec: 28,
  items: [
    { name: 'Google', category: 'Cloud & AI', accent: 'sky' },
    { name: 'Deloitte', category: 'Consulting', accent: 'lime' },
    { name: 'Netflix', category: 'Streaming', accent: 'coral' },
    { name: 'Infosys', category: 'Enterprise IT', accent: 'teal' },
    { name: 'Amazon', category: 'Cloud & Retail', accent: 'sun' },
    { name: 'Oracle', category: 'Databases', accent: 'coral' },
    { name: 'Microsoft', category: 'Cloud & OS', accent: 'sky' },
    { name: 'TCS', category: 'Digital Tech', accent: 'violet' },
    { name: 'Cisco', category: 'Networking', accent: 'teal' },
    { name: 'Adobe', category: 'Creative Cloud', accent: 'coral' },
    { name: 'HSBC', category: 'FinTech', accent: 'slate' },
    { name: 'Walmart', category: 'Global Tech', accent: 'sky' },
    { name: 'Cognizant', category: 'IT Services', accent: 'teal' },
    { name: 'Salesforce', category: 'CRM Cloud', accent: 'sky' },
    { name: 'IBM', category: 'Hybrid Cloud', accent: 'violet' },
    { name: 'PayPal', category: 'Payments', accent: 'sky' },
    { name: 'NVIDIA', category: 'AI Compute', accent: 'lime' },
    { name: 'Accenture', category: 'Advisory', accent: 'violet' },
    { name: 'Intel', category: 'Semiconductors', accent: 'sky' },
    { name: 'Shopify', category: 'Commerce', accent: 'lime' },
    { name: 'Wipro', category: 'Engineering', accent: 'teal' },
    { name: 'ServiceNow', category: 'Workflows', accent: 'teal' },
    { name: 'Capgemini', category: 'Transformation', accent: 'sky' },
    { name: 'Stripe', category: 'FinTech API', accent: 'violet' },
  ],
};

function formatCampusImage(doc, usedByMap = null) {
  const out = {
    id: doc._id,
    title: doc.title,
    mimeType: doc.mimeType,
    size: doc.size,
    isActive: Boolean(doc.isActive),
    sortOrder: Number(doc.sortOrder) || 0,
    createdAt: doc.createdAt,
  };
  if (usedByMap) {
    out.usedBy = usedByMap.get(String(doc._id)) || 0;
  }
  return out;
}

async function cleanupUploadedFiles(files) {
  if (!Array.isArray(files) || files.length === 0) return;
  await Promise.allSettled(
    files.map((f) => (f && f.path ? fs.promises.unlink(f.path).catch(() => {}) : Promise.resolve()))
  );
}

function sanitizeUploadTitle(rawTitle, originalName) {
  let candidate = typeof rawTitle === 'string' ? rawTitle.trim() : '';
  if (!candidate && typeof originalName === 'string') {
    candidate = path.basename(originalName, path.extname(originalName))
      .replace(/[_-]+/g, ' ')
      .trim();
  }
  if (candidate.length < 2) return 'Campus photo';
  return candidate.slice(0, 80);
}

function parseOptionalTitles(rawTitles) {
  if (Array.isArray(rawTitles)) return rawTitles;
  if (typeof rawTitles === 'string') {
    const trimmed = rawTitles.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed : [trimmed];
      } catch (_) {
        return [trimmed];
      }
    }
    return [trimmed];
  }
  return [];
}

/**
 * Resolve stored relative campus image filename strictly inside SHOWCASE_UPLOAD_DIR.
 */
function resolveSafeShowcasePath(relFilePath) {
  if (typeof relFilePath !== 'string' || !relFilePath || relFilePath.includes('..')) {
    return null;
  }
  const baseDir = path.resolve(resolveShowcaseUploadDir());
  const cleanName = path.basename(relFilePath);
  if (cleanName !== relFilePath) return null;
  const fullPath = path.resolve(baseDir, cleanName);
  if (!fullPath.startsWith(baseDir + path.sep)) return null;
  return fullPath;
}

/**
 * GET /api/showcase
 * Active campus images sorted by sortOrder; admin passing ?all=true gets inactive ones and usedBy counts.
 */
const listCampusImages = asyncHandler(async (req, res) => {
  const isAdminAll = req.user.role === 'admin' && String(req.query.all || '').toLowerCase() === 'true';
  const filter = isAdminAll ? {} : { isActive: true };

  const docs = await CampusImage.find(filter)
    .sort({ sortOrder: 1, createdAt: 1 })
    .limit(MAX_SHOWCASE_IMAGES)
    .lean();

  let usedByMap = null;
  if (isAdminAll && docs.length > 0) {
    const counts = await User.aggregate([
      { $match: { coverImage: { $in: docs.map((d) => d._id) } } },
      { $group: { _id: '$coverImage', count: { $sum: 1 } } },
    ]);
    usedByMap = new Map(counts.map((c) => [String(c._id), c.count]));
  }

  return res.status(200).json({
    success: true,
    message: 'Campus showcase images fetched successfully',
    data: {
      items: docs.map((d) => formatCampusImage(d, usedByMap)),
      maxImages: MAX_SHOWCASE_IMAGES,
    },
  });
});

/**
 * GET /api/showcase/:id/image
 * Stream an authorized campus showcase image file cleanly without static exposure.
 */
const getCampusImageFile = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid showcase image ID.' });
  }

  const doc = await CampusImage.findById(id).select('+data').lean();
  if (!doc || (req.user.role !== 'admin' && !doc.isActive)) {
    return res.status(404).json({ success: false, message: 'Campus image not found.' });
  }

  const fullPath = resolveSafeShowcasePath(doc.filePath);
  if (!fullPath) {
    return res.status(404).json({ success: false, message: 'Campus image file unavailable.' });
  }

  let stat = null;
  try {
    stat = await fs.promises.stat(fullPath);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  if (stat) {
    const etag = `"showcase-${doc._id}-${Math.trunc(stat.mtimeMs)}-${doc.size}"`;
    res.set('Content-Type', doc.mimeType);
    res.set('Cache-Control', 'private, max-age=3600');
    res.set('ETag', etag);

    if (req.headers['if-none-match'] === etag) {
      return res.status(304).end();
    }

    return res.status(200).sendFile(fullPath);
  }

  if (!doc.data) {
    return res.status(404).json({ success: false, message: 'Campus image file not found.' });
  }

  const buffer = Buffer.isBuffer(doc.data)
    ? doc.data
    : Buffer.from(doc.data.buffer || doc.data);
  const etag = `"showcase-${doc._id}-${buffer.length}"`;
  res.set('Content-Type', doc.mimeType);
  res.set('Cache-Control', 'private, max-age=3600');
  res.set('ETag', etag);

  if (req.headers['if-none-match'] === etag) {
    return res.status(304).end();
  }

  res.set('Content-Length', String(buffer.length));
  return res.status(200).send(buffer);
});

/**
 * POST /api/showcase
 * Admin uploads 1..10 landscape campus photos (field name: 'images'), capped at 12 total in DB.
 */
const uploadCampusImages = asyncHandler(async (req, res) => {
  const files = Array.isArray(req.files) ? req.files : [];
  if (files.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Please select at least one JPEG, PNG, or WebP image to upload.',
    });
  }

  const existingCount = await CampusImage.countDocuments();
  if (existingCount + files.length > MAX_SHOWCASE_IMAGES) {
    await cleanupUploadedFiles(files);
    return res.status(400).json({
      success: false,
      message: `Maximum of ${MAX_SHOWCASE_IMAGES} campus showcase images allowed (${existingCount} currently saved).`,
    });
  }

  // Validate magic bytes and buffer every file before saving any document
  const fileBuffers = [];
  for (const file of files) {
    const buf = await fs.promises.readFile(file.path);
    if (!hasValidImageMagicBytes(buf, buf.length, file.mimetype)) {
      await cleanupUploadedFiles(files);
      return res.status(415).json({
        success: false,
        message: 'Invalid file content. One or more files do not match JPEG, PNG, or WebP signatures.',
      });
    }
    fileBuffers.push(buf);
  }

  const titles = parseOptionalTitles(req.body && req.body.titles);
  const topDoc = await CampusImage.findOne().sort({ sortOrder: -1 }).select('sortOrder').lean();
  const baseOrder = topDoc && Number.isFinite(topDoc.sortOrder) ? topDoc.sortOrder + 1 : 0;

  const docsToInsert = files.map((file, idx) => ({
    title: sanitizeUploadTitle(titles[idx], file.originalname),
    filePath: path.basename(file.filename || file.path),
    mimeType: file.mimetype,
    size: file.size,
    data: fileBuffers[idx],
    isActive: true,
    sortOrder: baseOrder + idx,
    uploadedBy: req.user._id,
  }));

  try {
    const created = await CampusImage.insertMany(docsToInsert);
    return res.status(201).json({
      success: true,
      message: `${created.length} campus image${created.length === 1 ? '' : 's'} uploaded successfully`,
      data: {
        items: created.map((d) => formatCampusImage(d)),
      },
    });
  } catch (err) {
    await cleanupUploadedFiles(files);
    throw err;
  }
});

/**
 * PATCH /api/showcase/:id
 * Admin updates title, isActive visibility, or sortOrder.
 */
const updateCampusImage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid showcase image ID.' });
  }
  if (!isPlainObject(req.body)) {
    return res.status(400).json({ success: false, message: 'Invalid request body.' });
  }

  const allowed = new Set(['title', 'isActive', 'sortOrder']);
  const keys = Object.keys(req.body);
  const errors = {};
  if (keys.length === 0) errors.body = 'Provide title, isActive, or sortOrder to update';
  for (const key of keys) {
    if (!allowed.has(key)) errors[key] = `Unexpected field: ${key}`;
  }

  const updates = {};
  if (req.body.title !== undefined) {
    if (typeof req.body.title !== 'string') {
      errors.title = 'Title must be a string';
    } else {
      const t = req.body.title.trim();
      if (t.length < 2 || t.length > 80) errors.title = 'Title must be 2 to 80 characters';
      else updates.title = t;
    }
  }
  if (req.body.isActive !== undefined) {
    if (typeof req.body.isActive !== 'boolean') errors.isActive = 'isActive must be a boolean';
    else updates.isActive = req.body.isActive;
  }
  if (req.body.sortOrder !== undefined) {
    const order = Number(req.body.sortOrder);
    if (!Number.isFinite(order)) errors.sortOrder = 'sortOrder must be a valid number';
    else updates.sortOrder = Math.trunc(order);
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const updated = await CampusImage.findByIdAndUpdate(
    id,
    { $set: updates },
    { new: true, runValidators: true, lean: true }
  );
  if (!updated) {
    return res.status(404).json({ success: false, message: 'Campus showcase image not found.' });
  }

  return res.status(200).json({
    success: true,
    message: 'Campus showcase image updated',
    data: formatCampusImage(updated),
  });
});

/**
 * DELETE /api/showcase/:id
 * Admin deletes DB record, clears references from Student.coverImage, and removes file cleanly.
 */
const deleteCampusImage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid showcase image ID.' });
  }

  const deleted = await CampusImage.findByIdAndDelete(id).lean();
  if (!deleted) {
    return res.status(404).json({ success: false, message: 'Campus showcase image not found.' });
  }

  await User.updateMany({ coverImage: id }, { $set: { coverImage: null } });

  const fullPath = resolveSafeShowcasePath(deleted.filePath);
  if (fullPath) {
    try {
      await fs.promises.unlink(fullPath);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }

  return res.status(200).json({
    success: true,
    message: 'Campus showcase image deleted',
    data: { id },
  });
});

/* --- Partner Marquee Config Helpers (Student Digital ID Marquee & Admin Editor) --- */
function formatPartnerShowcase(doc) {
  return {
    enabled: Boolean(doc.enabled),
    heading: doc.heading || DEFAULT_PARTNERS.heading,
    subheading: doc.subheading || '',
    speedSec: Number(doc.speedSec) || DEFAULT_PARTNERS.speedSec,
    items: Array.isArray(doc.items)
      ? doc.items.map((item) => ({
          name: item.name,
          category: item.category || '',
          accent: ALLOWED_ACCENT_SET.has(item.accent) ? item.accent : 'teal',
        }))
      : [],
    updatedAt: doc.updatedAt || null,
  };
}

const getShowcase = asyncHandler(async (req, res) => {
  let doc = await ShowcaseConfig.findOne({ key: PARTNER_KEY }).lean();
  if (!doc) {
    doc = await ShowcaseConfig.findOneAndUpdate(
      { key: PARTNER_KEY },
      { $setOnInsert: DEFAULT_PARTNERS },
      { upsert: true, new: true, lean: true }
    );
  }
  const formatted = formatPartnerShowcase(doc);
  if (!formatted.enabled && req.user.role !== 'admin') {
    return res.status(200).json({
      success: true,
      data: { enabled: false, heading: '', subheading: '', speedSec: formatted.speedSec, items: [] },
    });
  }
  return res.status(200).json({ success: true, data: formatted });
});

const updateShowcase = asyncHandler(async (req, res) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({ success: false, message: 'Invalid request body' });
  }
  const errors = {};
  const keys = Object.keys(req.body);
  if (keys.length === 0) errors.body = 'Provide at least one showcase field to update';
  for (const key of keys) {
    if (!ALLOWED_PARTNER_FIELDS.has(key)) errors[key] = `Unexpected field: ${key}`;
  }
  const clean = {};
  if (req.body.enabled !== undefined) {
    if (typeof req.body.enabled !== 'boolean') errors.enabled = 'Enabled must be a boolean';
    else clean.enabled = req.body.enabled;
  }
  if (req.body.heading !== undefined) {
    if (typeof req.body.heading !== 'string' || req.body.heading.trim().length < 2 || req.body.heading.trim().length > 100) {
      errors.heading = 'Heading must be between 2 and 100 characters';
    } else clean.heading = req.body.heading.trim();
  }
  if (req.body.subheading !== undefined) {
    if (typeof req.body.subheading !== 'string' || req.body.subheading.trim().length > 160) {
      errors.subheading = 'Subheading cannot exceed 160 characters';
    } else clean.subheading = req.body.subheading.trim();
  }
  if (req.body.speedSec !== undefined) {
    const num = Number(req.body.speedSec);
    if (!Number.isInteger(num) || num < 14 || num > 60) errors.speedSec = 'Scroll cycle must be 14–60 seconds';
    else clean.speedSec = num;
  }
  if (req.body.items !== undefined) {
    if (!Array.isArray(req.body.items) || req.body.items.length > 48) {
      errors.items = 'Items must be an array of at most 48 entries';
    } else {
      const cleanItems = [];
      for (let i = 0; i < req.body.items.length; i += 1) {
        const raw = req.body.items[i];
        if (!isPlainObject(raw)) { errors.items = `Partner #${i + 1} must be an object`; break; }
        for (const k of Object.keys(raw)) {
          if (!ALLOWED_ITEM_FIELDS.has(k)) { errors.items = `Unexpected field "${k}"`; break; }
        }
        if (errors.items) break;
        if (typeof raw.name !== 'string' || !raw.name.trim() || raw.name.trim().length > 40) {
          errors.items = `Partner #${i + 1} name must be 1–40 chars`; break;
        }
        const category = raw.category === undefined ? '' : raw.category;
        if (typeof category !== 'string' || category.trim().length > 32) {
          errors.items = `Partner #${i + 1} category max 32 chars`; break;
        }
        const accentRaw = raw.accent === undefined ? ALLOWED_ACCENTS[i % ALLOWED_ACCENTS.length] : raw.accent;
        if (typeof accentRaw !== 'string' || !ALLOWED_ACCENT_SET.has(accentRaw)) {
          errors.items = `Partner #${i + 1} has invalid accent`; break;
        }
        cleanItems.push({ name: raw.name.trim(), category: category.trim(), accent: accentRaw });
      }
      if (!errors.items) clean.items = cleanItems;
    }
  }
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }
  clean.updatedBy = req.user._id;
  clean.updatedAt = new Date();
  const updated = await ShowcaseConfig.findOneAndUpdate(
    { key: PARTNER_KEY },
    { $set: clean, $setOnInsert: { key: PARTNER_KEY } },
    { upsert: true, new: true, runValidators: true, lean: true }
  );
  return res.status(200).json({
    success: true,
    message: 'Showcase updated successfully',
    data: formatPartnerShowcase(updated),
  });
});

/**
 * PUT /api/auth/profile/cover and PUT /api/students/profile/cover
 * Updates User.coverImage (single source of truth for all user roles) or resets to null.
 */
const updateCover = asyncHandler(async (req, res) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: { body: 'Invalid request body' },
    });
  }

  const keys = Object.keys(req.body);
  if (keys.some((k) => k !== 'coverImageId') || req.body.coverImageId === undefined) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: { coverImageId: 'Provide coverImageId (valid ID or null)' },
    });
  }

  const { coverImageId } = req.body;
  let nextCoverId = null;

  if (coverImageId !== null) {
    if (typeof coverImageId !== 'string' || !mongoose.isValidObjectId(coverImageId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid cover image ID.',
        errors: { coverImageId: 'Must be a valid showcase image ID or null' },
      });
    }
    const imageDoc = await CampusImage.findOne({
      _id: coverImageId,
      isActive: true,
    })
      .select('_id')
      .lean();
    if (!imageDoc) {
      return res.status(400).json({
        success: false,
        message: 'Selected cover image does not exist or is inactive.',
        errors: { coverImageId: 'Selected cover image is unavailable' },
      });
    }
    nextCoverId = imageDoc._id;
  }

  await User.updateOne({ _id: req.user._id }, { $set: { coverImage: nextCoverId } });

  return res.status(200).json({
    success: true,
    message: nextCoverId ? 'Profile cover updated' : 'Profile cover reset to default',
    data: { coverImageId: nextCoverId },
  });
});

module.exports = {
  listCampusImages,
  getCampusImageFile,
  uploadCampusImages,
  updateCampusImage,
  deleteCampusImage,
  getShowcase,
  updateShowcase,
  updateCover,
  resolveActiveCoverId,
};

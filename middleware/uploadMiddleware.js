/**
 * Configures Multer file upload middlewares for profile photos (memory),
 * campus showcase images (disk), and bulk CSV imports with size/type guards.
 */
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const multer = require('multer');

const ALLOWED_MIME_EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_SHOWCASE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_RESULTS_CSV_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_SHOWCASE_FILES_PER_REQUEST = 10;

// Store uploaded profile photos in memory so they can be validated and persisted directly in MongoDB
const storage = multer.memoryStorage();

function resolveShowcaseUploadDir() {
  const configured = (process.env.SHOWCASE_UPLOAD_DIR || '').trim();
  const relOrAbs = configured || (process.env.VERCEL ? path.join(os.tmpdir(), 'sims-showcase') : 'uploads/showcase');
  return path.isAbsolute(relOrAbs)
    ? relOrAbs
    : path.resolve(process.cwd(), relOrAbs);
}

const showcaseStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = resolveShowcaseUploadDir();
    fs.promises
      .mkdir(dir, { recursive: true })
      .then(() => cb(null, dir))
      .catch((err) => cb(err));
  },
  filename: (req, file, cb) => {
    const ext = ALLOWED_MIME_EXTENSIONS[file.mimetype] || '.bin';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME_EXTENSIONS[file.mimetype]) {
    const err = new Error(
      'Unsupported file type. Only JPEG, PNG, and WebP images are allowed.'
    );
    err.statusCode = 415;
    return cb(err, false);
  }
  return cb(null, true);
}

const ALLOWED_CSV_MIMES = new Set([
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'text/plain',
]);

function csvFileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isCsvMime = file.mimetype === 'text/csv' || file.mimetype === 'application/csv';
  if (isCsvMime || (ext === '.csv' && (!file.mimetype || ALLOWED_CSV_MIMES.has(file.mimetype)))) {
    return cb(null, true);
  }
  const err = new Error('Unsupported file type. Only CSV (.csv) files are allowed.');
  err.statusCode = 415;
  return cb(err, false);
}

const uploadPhotoMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_PHOTO_BYTES,
    files: 1,
  },
}).single('photo');

const uploadShowcaseMiddleware = multer({
  storage: showcaseStorage,
  fileFilter,
  limits: {
    fileSize: MAX_SHOWCASE_BYTES,
    files: MAX_SHOWCASE_FILES_PER_REQUEST,
  },
}).array('images', MAX_SHOWCASE_FILES_PER_REQUEST);

const uploadResultsCsvMiddleware = multer({
  storage,
  fileFilter: csvFileFilter,
  limits: {
    fileSize: MAX_RESULTS_CSV_BYTES,
    files: 1,
  },
}).single('file');

module.exports = {
  uploadPhotoMiddleware,
  uploadShowcaseMiddleware,
  uploadResultsCsvMiddleware,
  resolveShowcaseUploadDir,
};

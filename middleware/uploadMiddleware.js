const multer = require('multer');

const ALLOWED_MIME_EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB

// Store uploaded photos in memory so they can be validated and persisted directly in MongoDB
const storage = multer.memoryStorage();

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

const uploadPhotoMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_PHOTO_BYTES,
    files: 1,
  },
}).single('photo');

module.exports = {
  uploadPhotoMiddleware,
  ALLOWED_MIME_EXTENSIONS,
  MAX_PHOTO_BYTES,
};

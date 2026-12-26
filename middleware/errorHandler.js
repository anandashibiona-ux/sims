/**
 * Central Express error handler mapping validation, auth, upload, and DB errors
 * into safe `{ success: false, message }` JSON responses without stack leaks.
 */
const multer = require('multer');

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Server-side logging only (never send stack traces or internal paths to clients)
  console.error(`[Error] ${req.method} ${req.originalUrl}:`, err.message);

  // Malformed JSON payload
  if (err instanceof SyntaxError && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request body.',
    });
  }

  // Express JSON body size exceeded
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request payload is too large.',
    });
  }

  // Multer upload errors
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        message: 'Uploaded file exceeds the maximum allowed size limit.',
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Too many files uploaded in a single request.',
      });
    }
    return res.status(400).json({
      success: false,
      message: 'Invalid file upload request.',
    });
  }

  // JWT verification errors
  if (
    err.name === 'JsonWebTokenError' ||
    err.name === 'TokenExpiredError' ||
    err.name === 'NotBeforeError'
  ) {
    return res.status(401).json({
      success: false,
      message:
        err.name === 'TokenExpiredError'
          ? 'Authentication token has expired.'
          : 'Invalid authentication token.',
    });
  }

  // Mongoose ValidationError
  if (err.name === 'ValidationError' && err.errors) {
    const errors = {};
    for (const [field, detail] of Object.entries(err.errors)) {
      errors[field] = detail.message;
    }
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors,
    });
  }

  // Mongoose CastError (invalid ObjectId or field type)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid value for ${err.path || 'parameter'}.`,
    });
  }

  // MongoDB duplicate key error (11000)
  if (err.code === 11000) {
    const keyFields = Object.keys(err.keyPattern || err.keyValue || {});
    const field = keyFields[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `${field} is already in use.`,
      errors: { [field]: `${field} is already registered.` },
    });
  }

  // Custom application errors carrying statusCode
  const statusCode =
    Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : 500;

  const responseBody = {
    success: false,
    message:
      statusCode === 500
        ? 'An unexpected internal server error occurred.'
        : err.message || 'Request failed.',
  };

  if (err.errors && typeof err.errors === 'object') {
    responseBody.errors = err.errors;
  }

  return res.status(statusCode).json(responseBody);
}

module.exports = errorHandler;

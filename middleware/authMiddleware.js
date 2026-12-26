/**
 * Verifies Bearer HS256 JWT tokens and loads the live user record from MongoDB.
 * Attaches req.user and blocks inactive or missing accounts before route handlers run.
 */
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

function createAuthError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/**
 * Verify Bearer JWT (HS256), load current user from DB, and ensure account is active.
 * Never trusts the role embedded in the JWT; always reads current user.role from MongoDB.
 */
const authMiddleware = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    throw createAuthError(401, 'Authentication required. Missing Bearer token.');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw createAuthError(401, 'Authentication required. Empty token.');
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 32) {
    throw new Error('JWT_SECRET is not configured properly');
  }

  // jwt.verify errors (JsonWebTokenError / TokenExpiredError) are mapped to 401 by errorHandler
  const decoded = jwt.verify(token, secret.trim(), {
    algorithms: ['HS256'],
  });

  if (!decoded || !mongoose.isValidObjectId(decoded.id)) {
    throw createAuthError(401, 'Invalid authentication token.');
  }

  const user = await User.findById(decoded.id)
    .select('_id name email role isActive hasPhoto photoUpdatedAt coverImage createdAt')
    .lean();
  if (!user) {
    throw createAuthError(401, 'User account not found.');
  }

  if (!user.isActive) {
    throw createAuthError(403, 'Account is deactivated.');
  }

  req.user = user;
  next();
});

module.exports = authMiddleware;

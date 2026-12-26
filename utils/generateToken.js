/**
 * Signs short-lived HS256 JWT tokens containing only user id and role.
 * Called by controllers/authController.js on login and verified in authMiddleware.
 */
const jwt = require('jsonwebtoken');

function generateToken(id, role) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 32) {
    throw new Error('JWT_SECRET is not configured properly');
  }

  return jwt.sign(
    { id: String(id), role: String(role).toLowerCase() },
    secret.trim(),
    {
      algorithm: 'HS256',
      expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    }
  );
}

module.exports = generateToken;

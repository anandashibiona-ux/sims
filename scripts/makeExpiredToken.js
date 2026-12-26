/**
 * CLI utility that generates an expired HS256 JWT token for Postman RBAC tests.
 * Uses JWT_SECRET from .env without modifying the database.
 */
require('dotenv').config();
const jwt = require('jsonwebtoken');

const secret = process.env.JWT_SECRET;
if (!secret || secret.trim().length < 32) {
  console.error(
    'Error: JWT_SECRET environment variable must be set and at least 32 characters long.'
  );
  process.exit(1);
}

const userId = process.argv[2] || '507f1f77bcf86cd799439011';
const role = (process.argv[3] || 'student').toLowerCase();

const expiredToken = jwt.sign(
  { id: userId, role },
  secret.trim(),
  {
    algorithm: 'HS256',
    expiresIn: '-10s',
  }
);

console.log(expiredToken);

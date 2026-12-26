/**
 * Express routes for authentication, session inspection, password security,
 * login activity, and signed-in user portrait/cover endpoints (/api/auth/*).
 */
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const {
  register,
  login,
  getMe,
  logout,
  updateMyProfile,
  changePassword,
  getMyActivity,
} = require('../controllers/authController');
const {
  uploadMyPhoto,
  getMyPhoto,
  getUserPhoto,
} = require('../controllers/fileController');
const { updateCover } = require('../controllers/showcaseController');
const authMiddleware = require('../middleware/authMiddleware');
const { uploadPhotoMiddleware } = require('../middleware/uploadMiddleware');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: () => {
    const parsed = Number.parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 100;
  },
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many authentication attempts. Please try again later.',
    });
  },
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.get('/me', authMiddleware, getMe);
router.put('/profile', authMiddleware, updateMyProfile);
router.post('/profile/photo', authMiddleware, uploadPhotoMiddleware, uploadMyPhoto);
router.get('/profile/photo', authMiddleware, getMyPhoto);
router.put('/profile/cover', authMiddleware, updateCover);
router.get('/users/:id/photo', authMiddleware, getUserPhoto);
router.post('/logout', authMiddleware, logout);
router.put('/change-password', authMiddleware, changePassword);
router.get('/activity', authMiddleware, getMyActivity);

module.exports = router;

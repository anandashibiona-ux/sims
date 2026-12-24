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
const authMiddleware = require('../middleware/authMiddleware');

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
router.post('/logout', authMiddleware, logout);
router.put('/change-password', authMiddleware, changePassword);
router.get('/activity', authMiddleware, getMyActivity);

module.exports = router;

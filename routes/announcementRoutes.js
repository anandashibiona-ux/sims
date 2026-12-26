/**
 * Express routes for role-scoped campus announcements (/api/announcements/*).
 * Enforces RBAC before delegating to controllers/announcementController.js.
 */
const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');
const {
  listAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} = require('../controllers/announcementController');

const router = express.Router();

router.use(authMiddleware);

router.get('/', allowRoles('admin', 'faculty', 'student'), listAnnouncements);
router.post('/', allowRoles('admin', 'faculty'), createAnnouncement);
router.put('/:id', allowRoles('admin', 'faculty'), updateAnnouncement);
router.delete('/:id', allowRoles('admin', 'faculty'), deleteAnnouncement);

module.exports = router;

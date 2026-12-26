/**
 * Express routes restricted strictly to authenticated Admin accounts (/api/admin/*).
 * Covers telemetry stats, audit logs, user/student/faculty lifecycle, and CSV export.
 */
const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');
const {
  listUsers,
  createFaculty,
  updateUserRole,
  updateUserStatus,
  exportStudentsCsv,
  getAdminStats,
  getUserActivityByAdmin,
  getAdminActivity,
  createStudentByAdmin,
  bulkUpdateStudentStatus,
  bulkDeleteStudents,
} = require('../controllers/adminController');
const { getShowcase, updateShowcase } = require('../controllers/showcaseController');

const router = express.Router();

// Every admin route requires authentication and the admin role
router.use(authMiddleware, allowRoles('admin'));

router.get('/stats', getAdminStats);
router.get('/activity', getAdminActivity);
router.get('/users', listUsers);
router.get('/users/:id/activity', getUserActivityByAdmin);
router.post('/faculty', createFaculty);
router.put('/users/:id/role', updateUserRole);
router.patch('/users/:id/status', updateUserStatus);
router.post('/students', createStudentByAdmin);
router.patch('/students/bulk-status', bulkUpdateStudentStatus);
router.post('/students/bulk-delete', bulkDeleteStudents);
router.get('/students/export', exportStudentsCsv);
router.get('/showcase', getShowcase);
router.put('/showcase', updateShowcase);

module.exports = router;

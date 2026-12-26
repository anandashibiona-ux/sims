/**
 * Express routes for student self-service profile/cover/photo endpoints
 * and Admin/Faculty student directory CRUD operations (/api/students/*).
 */
const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');
const { uploadPhotoMiddleware } = require('../middleware/uploadMiddleware');
const {
  uploadProfilePhoto,
  getStudentPhoto,
} = require('../controllers/fileController');
const { updateCover } = require('../controllers/showcaseController');
const {
  getOwnProfile,
  updateOwnProfile,
  listStudents,
  getStudentById,
  updateStudentById,
  deleteStudentById,
} = require('../controllers/studentController');

const router = express.Router();

// All student routes require authentication
router.use(authMiddleware);

// Profile routes must be declared BEFORE /:id routes
router.get('/profile', allowRoles('student'), getOwnProfile);
router.put('/profile', allowRoles('student'), updateOwnProfile);
router.put('/profile/cover', allowRoles('student'), updateCover);
router.post(
  '/profile/photo',
  allowRoles('student'),
  uploadPhotoMiddleware,
  uploadProfilePhoto
);

// Admin & Faculty read, Admin update/delete, protected photo stream
router.get('/', allowRoles('admin', 'faculty'), listStudents);
router.get('/:id/photo', allowRoles('admin', 'faculty', 'student'), getStudentPhoto);
router.get('/:id', allowRoles('admin', 'faculty'), getStudentById);
router.put('/:id', allowRoles('admin'), updateStudentById);
router.delete('/:id', allowRoles('admin'), deleteStudentById);

module.exports = router;

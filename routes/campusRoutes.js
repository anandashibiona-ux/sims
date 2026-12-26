/**
 * Express routes for extended campus modules: Results, Services, Calendar,
 * Events, Mentors, and Fees (/api/campus/*), protected by auth + RBAC.
 */
const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');
const { uploadResultsCsvMiddleware } = require('../middleware/uploadMiddleware');
const {
  getResults,
  createResult,
  importResultsCsv,
  updateResult,
  deleteResult,
  getServices,
  createServiceRequest,
  updateServiceRequest,
  deleteServiceRequest,
  getCalendarItems,
  createCalendarItem,
  updateCalendarItem,
  deleteCalendarItem,
  getEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  registerForEvent,
  cancelEventRegistration,
  getMentors,
  getMyMentorProfile,
  updateMyMentorProfile,
  createMentor,
  updateMentor,
  deleteMentor,
  getMentorInquiries,
  createMentorInquiry,
  updateMentorInquiry,
  getFees,
  createFee,
  updateFee,
  deleteFee,
  submitFeePayment,
  getStudentCampusSnapshot,
} = require('../controllers/campusController');

const router = express.Router();

router.use(authMiddleware);

// Results
router.get('/results', allowRoles('student', 'faculty', 'admin'), getResults);
router.post('/results', allowRoles('admin'), createResult);
router.post('/results/import', allowRoles('admin'), uploadResultsCsvMiddleware, importResultsCsv);
router.put('/results/:id', allowRoles('admin'), updateResult);
router.delete('/results/:id', allowRoles('admin'), deleteResult);

// Campus Services
router.get('/services', allowRoles('student', 'admin'), getServices);
router.post('/services', allowRoles('student'), createServiceRequest);
router.patch('/services/:id', allowRoles('admin'), updateServiceRequest);
router.delete('/services/:id', allowRoles('student', 'admin'), deleteServiceRequest);

// Academic & Campus Calendar
router.get('/calendar', allowRoles('student', 'faculty', 'admin'), getCalendarItems);
router.post('/calendar', allowRoles('admin'), createCalendarItem);
router.put('/calendar/:id', allowRoles('admin'), updateCalendarItem);
router.delete('/calendar/:id', allowRoles('admin'), deleteCalendarItem);

// Events & Student Registration
router.get('/events', allowRoles('student', 'faculty', 'admin'), getEvents);
router.post('/events', allowRoles('admin'), createEvent);
router.put('/events/:id', allowRoles('admin'), updateEvent);
router.delete('/events/:id', allowRoles('admin'), deleteEvent);
router.post('/events/:id/register', allowRoles('student'), registerForEvent);
router.delete('/events/:id/register', allowRoles('student'), cancelEventRegistration);

// Contact Mentors
router.get('/mentors', allowRoles('student', 'faculty', 'admin'), getMentors);
router.get('/mentors/me', allowRoles('faculty'), getMyMentorProfile);
router.put('/mentors/me', allowRoles('faculty'), updateMyMentorProfile);
router.post('/mentors', allowRoles('admin'), createMentor);
router.put('/mentors/:id', allowRoles('admin'), updateMentor);
router.delete('/mentors/:id', allowRoles('admin'), deleteMentor);
router.get('/mentor-inquiries', allowRoles('student', 'faculty', 'admin'), getMentorInquiries);
router.post('/mentor-inquiries', allowRoles('student'), createMentorInquiry);
router.patch('/mentor-inquiries/:id', allowRoles('faculty', 'admin'), updateMentorInquiry);

// Fee & Payments
router.get('/fees', allowRoles('student', 'admin'), getFees);
router.post('/fees', allowRoles('admin'), createFee);
router.put('/fees/:id', allowRoles('admin'), updateFee);
router.delete('/fees/:id', allowRoles('admin'), deleteFee);
router.post('/fees/:id/submit', allowRoles('student'), submitFeePayment);

// Student Campus Snapshot (Admin Drawer)
router.get('/students/:studentId/summary', allowRoles('admin'), getStudentCampusSnapshot);

module.exports = router;

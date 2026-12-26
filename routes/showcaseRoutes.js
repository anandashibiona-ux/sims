/**
 * Express routes for Campus Showcase cover images and the Partner Showcase config
 * (/api/showcase/*). Declares static routes before /:id parameterized routes.
 */
const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');
const { uploadShowcaseMiddleware } = require('../middleware/uploadMiddleware');
const {
  listCampusImages,
  getCampusImageFile,
  uploadCampusImages,
  updateCampusImage,
  deleteCampusImage,
  getShowcase,
} = require('../controllers/showcaseController');

const router = express.Router();

router.use(authMiddleware);

// Static sub-routes declared before /:id routes
router.get('/partners', allowRoles('admin', 'faculty', 'student'), getShowcase);

router.get('/', allowRoles('admin', 'faculty', 'student'), listCampusImages);
router.post('/', allowRoles('admin'), uploadShowcaseMiddleware, uploadCampusImages);
router.get('/:id/image', allowRoles('admin', 'faculty', 'student'), getCampusImageFile);
router.patch('/:id', allowRoles('admin'), updateCampusImage);
router.delete('/:id', allowRoles('admin'), deleteCampusImage);

module.exports = router;

/**
 * College Management Routes
 */

const express = require('express');
const router = express.Router();
const collegeController = require('../controllers/collegeController');
const { authenticateUser, requireRole, requireCollegeAccess } = require('../middleware/auth');
const validation = require('../middleware/validation');
const { ROLES } = require('../config/constants');

router.use(authenticateUser);

router.get('/', collegeController.getAllColleges);

router.get('/:id', validation.validateId('id'), requireCollegeAccess, collegeController.getCollegeById);

router.get(
  '/:id/summary',
  validation.validateId('id'),
  requireRole(ROLES.COLLEGE_ADMIN),
  requireCollegeAccess,
  collegeController.getCollegeSummary
);

router.post(
  '/',
  requireRole(ROLES.COLLEGE_ADMIN),
  validation.requireFields('name', 'code'),
  collegeController.createCollege
);

router.put(
  '/:id',
  validation.validateId('id'),
  requireRole(ROLES.COLLEGE_ADMIN),
  requireCollegeAccess,
  collegeController.updateCollege
);

module.exports = router;

/**
 * Budget Request Routes
 */

const express = require('express');
const router = express.Router();
const budgetRequestController = require('../controllers/budgetRequestController');
const { authenticateUser, requireRole } = require('../middleware/auth');
const validation = require('../middleware/validation');
const { ROLES } = require('../config/constants');

router.use(authenticateUser);

router.get('/', budgetRequestController.getAllRequests);
router.get('/:id', validation.validateId('id'), budgetRequestController.getRequestById);

router.post(
  '/',
  validation.requireFields('category_id', 'requested_amount', 'reason'),
  validation.validateAmount('requested_amount'),
  budgetRequestController.createRequest
);

router.put(
  '/:id/review',
  validation.validateId('id'),
  requireRole(ROLES.COLLEGE_ADMIN),
  validation.requireFields('status'),
  budgetRequestController.reviewRequest
);

module.exports = router;

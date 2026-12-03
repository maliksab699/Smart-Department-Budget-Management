/**
 * Budget Management Routes
 */

const express = require('express');
const router = express.Router();
const budgetController = require('../controllers/budgetController');
const { authenticateUser, requireRole } = require('../middleware/auth');
const validation = require('../middleware/validation');
const { ROLES } = require('../config/constants');

router.use(authenticateUser);

router.get('/', budgetController.getAllBudgets);
router.get('/planned-vs-actual', budgetController.getPlannedVsActual);
router.get('/:id', validation.validateId('id'), budgetController.getBudgetById);

router.post(
  '/',
  requireRole(ROLES.COLLEGE_ADMIN),
  validation.requireFields('department_id', 'category_id', 'allocated_amount'),
  validation.validateAmount('allocated_amount'),
  budgetController.createBudget
);

router.put(
  '/:id',
  validation.validateId('id'),
  requireRole(ROLES.COLLEGE_ADMIN),
  validation.validateAmount('allocated_amount'),
  budgetController.updateBudget
);

router.delete(
  '/:id',
  validation.validateId('id'),
  requireRole(ROLES.COLLEGE_ADMIN),
  budgetController.deleteBudget
);

module.exports = router;

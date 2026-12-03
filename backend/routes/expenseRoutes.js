/**
 * Expense Management Routes
 */

const express = require('express');
const router = express.Router();
const expenseController = require('../controllers/expenseController');
const { authenticateUser } = require('../middleware/auth');
const validation = require('../middleware/validation');

router.use(authenticateUser);

router.get('/', expenseController.getAllExpenses);
router.get('/:id', validation.validateId('id'), expenseController.getExpenseById);

router.post(
  '/',
  validation.requireFields('category_id', 'description', 'amount'),
  validation.validateAmount('amount'),
  validation.validateDate('date'),
  expenseController.createExpense
);

router.put(
  '/:id',
  validation.validateId('id'),
  validation.validateAmount('amount'),
  validation.validateDate('date'),
  expenseController.updateExpense
);

router.delete('/:id', validation.validateId('id'), expenseController.deleteExpense);

module.exports = router;

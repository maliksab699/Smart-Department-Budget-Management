/**
 * Expense Management Controller
 * Records expenditure, automatically recalculates remaining budget and utilisation %,
 * triggers overspending alerts, and maintains audit trails.
 */

const expenseModel = require('../models/expenseModel');
const departmentModel = require('../models/departmentModel');
const budgetEngine = require('../services/budget/budgetEngine');
const alertEngine = require('../services/alerts/alertEngine');
const { recordAudit } = require('../services/auditService');
const { AUDIT_MODULES, ROLES } = require('../config/constants');
const { formatINR } = require('../utils/currency');
const { successResponse, errorResponse } = require('../utils/response');

const expenseController = {
  getAllExpenses: (req, res, next) => {
    try {
      const user = req.user;
      const filters = { ...req.query };

      // Strict department isolation:
      // If Department Admin, strictly enforce their own department_id
      if (user.role === ROLES.DEPARTMENT_ADMIN) {
        filters.department_id = user.department_id;
      } else if (user.role === ROLES.COLLEGE_ADMIN) {
        filters.college_id = user.college_id;
      }

      const expenses = expenseModel.getAll(filters);
      return successResponse(res, expenses, 'Expenses retrieved');
    } catch (err) {
      next(err);
    }
  },

  getExpenseById: (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const expense = expenseModel.getById(id);
      if (!expense) {
        return errorResponse(res, 'Expense not found', 404);
      }

      // Department isolation check
      if (req.user.role === ROLES.DEPARTMENT_ADMIN && expense.department_id !== req.user.department_id) {
        return errorResponse(
          res,
          '🚫 ACCESS RESTRICTED: You can only access your department\'s expenses.',
          403
        );
      }

      return successResponse(res, expense, 'Expense details retrieved');
    } catch (err) {
      next(err);
    }
  },

  createExpense: (req, res, next) => {
    try {
      const user = req.user;
      let {
        department_id,
        category_id,
        budget_id,
        description,
        amount,
        date,
        vendor,
        payment_method,
        receipt_url,
        status = 'APPROVED'
      } = req.body;

      // Department Admin can ONLY add expense for own department
      if (user.role === ROLES.DEPARTMENT_ADMIN) {
        department_id = user.department_id;
      }

      if (!department_id) {
        return errorResponse(res, 'Department ID is required', 400);
      }

      const dept = departmentModel.getById(department_id);
      if (!dept) {
        return errorResponse(res, 'Department not found', 404);
      }

      const newExpense = expenseModel.create({
        department_id,
        category_id,
        budget_id,
        description,
        amount,
        date: date || new Date().toISOString().substring(0, 10),
        vendor,
        payment_method,
        receipt_url,
        status,
        created_by: user.id
      });

      // Recalculate department financial standing and evaluate alerts
      const updatedMetrics = budgetEngine.calculateDepartmentMetrics(department_id);
      const alertResult = alertEngine.evaluateDepartment(department_id);

      // Audit Log
      recordAudit(req, {
        action: `Added expense of ${formatINR(amount)} for "${description}" (${dept.code})`,
        module: AUDIT_MODULES.EXPENSE,
        record_id: newExpense.id,
        department_id,
        college_id: dept.college_id,
        details: { amount, vendor, category_id, new_utilisation: updatedMetrics.utilisation_percentage }
      });

      return successResponse(
        res,
        {
          expense: newExpense,
          department_metrics: updatedMetrics,
          triggered_alert: alertResult ? alertResult.alert : null
        },
        `Expense of ${formatINR(amount)} recorded successfully`,
        201
      );
    } catch (err) {
      next(err);
    }
  },

  updateExpense: (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const user = req.user;
      const current = expenseModel.getById(id);
      if (!current) {
        return errorResponse(res, 'Expense not found', 404);
      }

      // Department isolation check
      if (user.role === ROLES.DEPARTMENT_ADMIN && current.department_id !== user.department_id) {
        return errorResponse(
          res,
          '🚫 ACCESS RESTRICTED: You can only edit your department\'s expenses.',
          403
        );
      }

      const updated = expenseModel.update(id, req.body);

      // Recalculate metrics & alerts
      const updatedMetrics = budgetEngine.calculateDepartmentMetrics(current.department_id);
      const alertResult = alertEngine.evaluateDepartment(current.department_id);

      recordAudit(req, {
        action: `Updated expense #${id} (${current.department_code}) to ${formatINR(updated.amount)}`,
        module: AUDIT_MODULES.EXPENSE,
        record_id: id,
        department_id: current.department_id,
        college_id: current.college_id,
        details: req.body
      });

      return successResponse(
        res,
        {
          expense: updated,
          department_metrics: updatedMetrics,
          triggered_alert: alertResult ? alertResult.alert : null
        },
        'Expense updated successfully'
      );
    } catch (err) {
      next(err);
    }
  },

  deleteExpense: (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const user = req.user;
      const current = expenseModel.getById(id);
      if (!current) {
        return errorResponse(res, 'Expense not found', 404);
      }

      // Department isolation check
      if (user.role === ROLES.DEPARTMENT_ADMIN && current.department_id !== user.department_id) {
        return errorResponse(
          res,
          '🚫 ACCESS RESTRICTED: You can only delete your department\'s expenses.',
          403
        );
      }

      expenseModel.delete(id);

      // Recalculate metrics & alerts
      const updatedMetrics = budgetEngine.calculateDepartmentMetrics(current.department_id);
      const alertResult = alertEngine.evaluateDepartment(current.department_id);

      recordAudit(req, {
        action: `Deleted expense #${id} (${formatINR(current.amount)}) for ${current.department_code}`,
        module: AUDIT_MODULES.EXPENSE,
        record_id: id,
        department_id: current.department_id,
        college_id: current.college_id
      });

      return successResponse(
        res,
        {
          department_metrics: updatedMetrics,
          triggered_alert: alertResult ? alertResult.alert : null
        },
        'Expense deleted successfully'
      );
    } catch (err) {
      next(err);
    }
  }
};

module.exports = expenseController;

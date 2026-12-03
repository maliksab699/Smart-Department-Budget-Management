/**
 * Budget Management Controller
 * Budget allocation, modification, and planned vs actual analysis
 */

const budgetModel = require('../models/budgetModel');
const departmentModel = require('../models/departmentModel');
const budgetEngine = require('../services/budget/budgetEngine');
const alertEngine = require('../services/alerts/alertEngine');
const { recordAudit } = require('../services/auditService');
const { AUDIT_MODULES, ROLES } = require('../config/constants');
const { formatINR } = require('../utils/currency');
const { successResponse, errorResponse } = require('../utils/response');

const budgetController = {
  getAllBudgets: (req, res, next) => {
    try {
      const user = req.user;
      const filters = { ...req.query };

      // Enforce strict department isolation
      if (user.role === ROLES.DEPARTMENT_ADMIN) {
        filters.department_id = user.department_id;
      } else if (user.role === ROLES.COLLEGE_ADMIN) {
        filters.college_id = user.college_id;
      }

      const budgets = budgetModel.getAll(filters);
      return successResponse(res, budgets, 'Budgets retrieved');
    } catch (err) {
      next(err);
    }
  },

  getBudgetById: (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const budget = budgetModel.getById(id);
      if (!budget) {
        return errorResponse(res, 'Budget not found', 404);
      }

      // Department isolation check
      if (req.user.role === ROLES.DEPARTMENT_ADMIN && budget.department_id !== req.user.department_id) {
        return errorResponse(
          res,
          '🚫 ACCESS RESTRICTED: You can only access your department\'s budget.',
          403
        );
      }

      return successResponse(res, budget, 'Budget details retrieved');
    } catch (err) {
      next(err);
    }
  },

  createBudget: (req, res, next) => {
    try {
      const {
        department_id,
        category_id,
        financial_year = '2026-2027',
        allocated_amount,
        planned_amount,
        start_date,
        end_date,
        description,
        status = 'ACTIVE'
      } = req.body;

      const dept = departmentModel.getById(department_id);
      if (!dept) {
        return errorResponse(res, 'Department not found', 404);
      }

      const newBudget = budgetModel.create({
        department_id,
        category_id,
        financial_year,
        allocated_amount,
        planned_amount,
        start_date,
        end_date,
        description,
        status
      });

      // Synchronize department total allocated budget if needed
      const allDeptBudgets = budgetModel.getAll({ department_id, financial_year });
      const totalAllocated = allDeptBudgets.reduce((acc, b) => acc + (b.allocated_amount || 0), 0);
      if (totalAllocated > dept.allocated_budget) {
        departmentModel.updateAllocatedBudget(department_id, totalAllocated);
      }

      // Re-evaluate alert levels
      alertEngine.evaluateDepartment(department_id);

      recordAudit(req, {
        action: `Allocated ${formatINR(allocated_amount)} to ${dept.code} (${newBudget.category_name || 'Category ' + category_id})`,
        module: AUDIT_MODULES.BUDGET,
        record_id: newBudget.id,
        department_id,
        college_id: dept.college_id,
        details: { allocated_amount, planned_amount, financial_year }
      });

      return successResponse(res, newBudget, 'Budget allocated successfully', 201);
    } catch (err) {
      next(err);
    }
  },

  updateBudget: (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const current = budgetModel.getById(id);
      if (!current) {
        return errorResponse(res, 'Budget not found', 404);
      }

      const updated = budgetModel.update(id, req.body);

      // Re-evaluate alerts
      alertEngine.evaluateDepartment(updated.department_id);

      recordAudit(req, {
        action: `Modified budget allocation #${id} for ${current.department_name} to ${formatINR(updated.allocated_amount)}`,
        module: AUDIT_MODULES.BUDGET,
        record_id: id,
        department_id: updated.department_id,
        college_id: updated.college_id,
        details: req.body
      });

      return successResponse(res, updated, 'Budget updated successfully');
    } catch (err) {
      next(err);
    }
  },

  deleteBudget: (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const current = budgetModel.getById(id);
      if (!current) {
        return errorResponse(res, 'Budget not found', 404);
      }

      budgetModel.delete(id);

      alertEngine.evaluateDepartment(current.department_id);

      recordAudit(req, {
        action: `Deleted budget #${id} (${current.category_name}) for ${current.department_name}`,
        module: AUDIT_MODULES.BUDGET,
        record_id: id,
        department_id: current.department_id,
        college_id: current.college_id
      });

      return successResponse(res, null, 'Budget deleted successfully');
    } catch (err) {
      next(err);
    }
  },

  getPlannedVsActual: (req, res, next) => {
    try {
      const deptId = parseInt(req.params.departmentId || req.query.department_id, 10);
      if (!deptId) {
        return errorResponse(res, 'Department ID is required', 400);
      }

      // Department isolation check
      if (req.user.role === ROLES.DEPARTMENT_ADMIN && req.user.department_id !== deptId) {
        return errorResponse(
          res,
          '🚫 ACCESS RESTRICTED: You can only access your department\'s data.',
          403
        );
      }

      const comparison = budgetEngine.getPlannedVsActual(deptId);
      return successResponse(res, comparison, 'Planned vs Actual analysis retrieved');
    } catch (err) {
      next(err);
    }
  }
};

module.exports = budgetController;

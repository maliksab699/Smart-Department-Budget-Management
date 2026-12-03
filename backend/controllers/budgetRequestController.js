/**
 * Budget Request Controller
 * Manages Department budget requests, review workflow (Approve/Reject),
 * and automatic budget reallocation upon approval.
 */

const budgetRequestModel = require('../models/budgetRequestModel');
const departmentModel = require('../models/departmentModel');
const budgetModel = require('../models/budgetModel');
const budgetEngine = require('../services/budget/budgetEngine');
const alertEngine = require('../services/alerts/alertEngine');
const { recordAudit } = require('../services/auditService');
const { AUDIT_MODULES, ROLES, REQUEST_STATUS } = require('../config/constants');
const { formatINR } = require('../utils/currency');
const { successResponse, errorResponse } = require('../utils/response');

const budgetRequestController = {
  getAllRequests: (req, res, next) => {
    try {
      const user = req.user;
      const filters = { ...req.query };

      // Strict department isolation
      if (user.role === ROLES.DEPARTMENT_ADMIN) {
        filters.department_id = user.department_id;
      } else if (user.role === ROLES.COLLEGE_ADMIN) {
        filters.college_id = user.college_id;
      }

      const requests = budgetRequestModel.getAll(filters);
      return successResponse(res, requests, 'Budget requests retrieved');
    } catch (err) {
      next(err);
    }
  },

  getRequestById: (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const user = req.user;
      const request = budgetRequestModel.getById(id);
      if (!request) {
        return errorResponse(res, 'Budget request not found', 404);
      }

      // Department isolation check
      if (user.role === ROLES.DEPARTMENT_ADMIN && request.department_id !== user.department_id) {
        return errorResponse(
          res,
          '🚫 ACCESS RESTRICTED: You can only view your department\'s budget requests.',
          403
        );
      }

      return successResponse(res, request, 'Budget request details retrieved');
    } catch (err) {
      next(err);
    }
  },

  createRequest: (req, res, next) => {
    try {
      const user = req.user;
      let {
        department_id,
        category_id,
        requested_amount,
        reason,
        urgency = 'MEDIUM',
        supporting_document
      } = req.body;

      if (!['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(urgency)) {
        return errorResponse(res, "Urgency must be 'LOW', 'MEDIUM', 'HIGH', or 'CRITICAL'", 400);
      }

      // Department Admin can only submit for their own department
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

      const newRequest = budgetRequestModel.create({
        department_id,
        category_id,
        requested_amount,
        reason,
        urgency,
        supporting_document,
        requested_by: user.id
      });

      recordAudit(req, {
        action: `Submitted budget request of ${formatINR(requested_amount)} for ${dept.code}: "${reason}"`,
        module: AUDIT_MODULES.BUDGET_REQUEST,
        record_id: newRequest.id,
        department_id,
        college_id: dept.college_id,
        details: { requested_amount, reason, category_id }
      });

      return successResponse(
        res,
        newRequest,
        `Budget request of ${formatINR(requested_amount)} submitted successfully`,
        201
      );
    } catch (err) {
      next(err);
    }
  },

  reviewRequest: (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const user = req.user;
      const { status, review_comment } = req.body;

      if (!['APPROVED', 'REJECTED'].includes(status)) {
        return errorResponse(res, "Status must be either 'APPROVED' or 'REJECTED'", 400);
      }

      const current = budgetRequestModel.getById(id);
      if (!current) {
        return errorResponse(res, 'Budget request not found', 404);
      }

      if (current.status !== 'PENDING') {
        return errorResponse(res, `This request has already been ${current.status.toLowerCase()}`, 400);
      }

      // Execute review update
      const reviewed = budgetRequestModel.review(id, {
        status,
        reviewed_by: user.id,
        review_comment: review_comment || null
      });

      let updatedMetrics = null;

      // If APPROVED: automatically increase the department's allocated budget in the database!
      if (status === 'APPROVED') {
        const dept = departmentModel.getById(current.department_id);
        const newAllocated = (dept.allocated_budget || 0) + Number(current.requested_amount);
        departmentModel.updateAllocatedBudget(current.department_id, newAllocated);

        // Also check if a budget for this category exists; if so, update its allocated_amount
        const existingCategoryBudget = budgetModel.getByDeptAndCategory(
          current.department_id,
          current.category_id
        );

        if (existingCategoryBudget) {
          budgetModel.update(existingCategoryBudget.id, {
            allocated_amount: (existingCategoryBudget.allocated_amount || 0) + Number(current.requested_amount)
          });
        }

        // Re-evaluate alerts with new higher allocated budget
        alertEngine.evaluateDepartment(current.department_id);
        updatedMetrics = budgetEngine.calculateDepartmentMetrics(current.department_id);
      }

      recordAudit(req, {
        action: `${status === 'APPROVED' ? 'Approved' : 'Rejected'} ${current.department_code} budget request #${id} for ${formatINR(current.requested_amount)}`,
        module: AUDIT_MODULES.BUDGET_REQUEST,
        record_id: id,
        department_id: current.department_id,
        college_id: current.college_id,
        details: { status, review_comment }
      });

      return successResponse(
        res,
        {
          request: reviewed,
          updated_department_metrics: updatedMetrics
        },
        `Budget request #${id} has been ${status.toLowerCase()}`
      );
    } catch (err) {
      next(err);
    }
  }
};

module.exports = budgetRequestController;

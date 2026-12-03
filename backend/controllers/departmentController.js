/**
 * Department Management Controller
 * Enforces strict department isolation for Department Admins
 */

const departmentModel = require('../models/departmentModel');
const budgetEngine = require('../services/budget/budgetEngine');
const { recordAudit } = require('../services/auditService');
const { AUDIT_MODULES, ROLES } = require('../config/constants');
const { successResponse, errorResponse } = require('../utils/response');

const departmentController = {
  getAllDepartments: (req, res, next) => {
    try {
      const user = req.user;

      // Strict Department Isolation: DEPARTMENT_ADMIN can ONLY view their own department
      if (user.role === ROLES.DEPARTMENT_ADMIN) {
        const dept = departmentModel.getById(user.department_id);
        return successResponse(res, dept ? [dept] : [], 'Department retrieved');
      }

      // College Admin
      const collegeId = user.college_id || 1;
      const departments = departmentModel.getAll(collegeId);
      return successResponse(res, departments, 'Departments retrieved');
    } catch (err) {
      next(err);
    }
  },

  getDepartmentById: (req, res, next) => {
    try {
      const targetId = parseInt(req.params.id, 10);
      const user = req.user;

      // Strict isolation check
      if (user.role === ROLES.DEPARTMENT_ADMIN && user.department_id !== targetId) {
        return errorResponse(
          res,
          '🚫 ACCESS RESTRICTED: You can only access your department\'s information.',
          403
        );
      }

      const dept = departmentModel.getById(targetId);
      if (!dept) {
        return errorResponse(res, 'Department not found', 404);
      }

      return successResponse(res, dept, 'Department details retrieved');
    } catch (err) {
      next(err);
    }
  },

  getDepartmentSummary: (req, res, next) => {
    try {
      const targetId = parseInt(req.params.id, 10);
      const user = req.user;

      // Strict isolation check
      if (user.role === ROLES.DEPARTMENT_ADMIN && user.department_id !== targetId) {
        return errorResponse(
          res,
          '🚫 ACCESS RESTRICTED: You can only access your department\'s information.',
          403
        );
      }

      const metrics = budgetEngine.calculateDepartmentMetrics(targetId);
      if (!metrics) {
        return errorResponse(res, 'Department not found', 404);
      }

      return successResponse(res, metrics, 'Department financial summary retrieved');
    } catch (err) {
      next(err);
    }
  },

  createDepartment: (req, res, next) => {
    try {
      const { name, code, description, allocated_budget, college_id } = req.body;
      const targetCollegeId = college_id || req.user.college_id || 1;

      const existing = departmentModel.getByCode(code, targetCollegeId);
      if (existing) {
        return errorResponse(res, 'Department code already exists in this college', 409);
      }

      const newDept = departmentModel.create({
        college_id: targetCollegeId,
        name,
        code,
        description,
        allocated_budget
      });

      recordAudit(req, {
        action: `Created new department: ${newDept.name} (${newDept.code}) with initial budget ₹${allocated_budget || 0}`,
        module: AUDIT_MODULES.DEPARTMENT,
        record_id: newDept.id,
        department_id: newDept.id,
        college_id: newDept.college_id
      });

      return successResponse(res, newDept, 'Department created successfully', 201);
    } catch (err) {
      next(err);
    }
  },

  updateDepartment: (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const updated = departmentModel.update(id, req.body);
      if (!updated) {
        return errorResponse(res, 'Department not found', 404);
      }

      recordAudit(req, {
        action: `Updated department info: ${updated.name}`,
        module: AUDIT_MODULES.DEPARTMENT,
        record_id: id,
        department_id: id,
        college_id: updated.college_id
      });

      return successResponse(res, updated, 'Department updated successfully');
    } catch (err) {
      next(err);
    }
  },

  deleteDepartment: (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const current = departmentModel.getById(id);
      if (!current) {
        return errorResponse(res, 'Department not found', 404);
      }

      departmentModel.delete(id);

      recordAudit(req, {
        action: `Deleted department: ${current.name} (${current.code})`,
        module: AUDIT_MODULES.DEPARTMENT,
        record_id: id,
        department_id: id,
        college_id: current.college_id
      });

      return successResponse(res, null, 'Department deleted successfully');
    } catch (err) {
      next(err);
    }
  }
};

module.exports = departmentController;

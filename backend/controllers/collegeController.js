/**
 * College Management Controller
 */

const collegeModel = require('../models/collegeModel');
const { recordAudit } = require('../services/auditService');
const { AUDIT_MODULES, ROLES } = require('../config/constants');
const { successResponse, errorResponse } = require('../utils/response');

const collegeController = {
  getAllColleges: (req, res, next) => {
    try {
      const college = collegeModel.getById(req.user.college_id || 1);
      return successResponse(res, college ? [college] : [], 'College retrieved');
    } catch (err) {
      next(err);
    }
  },

  getCollegeById: (req, res, next) => {
    try {
      const college = collegeModel.getById(req.params.id);
      if (!college) {
        return errorResponse(res, 'College not found', 404);
      }
      return successResponse(res, college, 'College details retrieved');
    } catch (err) {
      next(err);
    }
  },

  createCollege: (req, res, next) => {
    try {
      const { name, code, total_budget, currency, financial_year } = req.body;
      const existing = collegeModel.getByCode(code);
      if (existing) {
        return errorResponse(res, 'College code already exists', 409);
      }

      const college = collegeModel.create({ name, code, total_budget, currency, financial_year });

      recordAudit(req, {
        action: `Created college: ${college.name} (${college.code})`,
        module: AUDIT_MODULES.COLLEGE,
        record_id: college.id,
        college_id: college.id
      });

      return successResponse(res, college, 'College created successfully', 201);
    } catch (err) {
      next(err);
    }
  },

  updateCollege: (req, res, next) => {
    try {
      const id = req.params.id;
      const updated = collegeModel.update(id, req.body);
      if (!updated) {
        return errorResponse(res, 'College not found', 404);
      }

      recordAudit(req, {
        action: `Updated college configuration for: ${updated.name}`,
        module: AUDIT_MODULES.COLLEGE,
        record_id: id,
        college_id: id
      });

      return successResponse(res, updated, 'College updated successfully');
    } catch (err) {
      next(err);
    }
  },

  getCollegeSummary: (req, res, next) => {
    try {
      const id = req.params.id;
      const summary = collegeModel.getFinancialSummary(id);
      if (!summary) {
        return errorResponse(res, 'College not found', 404);
      }
      return successResponse(res, summary, 'College financial summary retrieved');
    } catch (err) {
      next(err);
    }
  }
};

module.exports = collegeController;

/**
 * Audit Log Controller
 * Strict department isolation on audit activity logs
 */

const auditLogModel = require('../models/auditLogModel');
const { ROLES } = require('../config/constants');
const { successResponse } = require('../utils/response');

const auditLogController = {
  getAuditLogs: (req, res, next) => {
    try {
      const user = req.user;
      const filters = { ...req.query };

      // Department isolation: Department users only see their own department's activity
      if (user.role === ROLES.DEPARTMENT_ADMIN) {
        filters.department_id = user.department_id;
      } else if (user.role === ROLES.COLLEGE_ADMIN) {
        filters.college_id = user.college_id;
      }

      const logs = auditLogModel.getAll(filters);
      return successResponse(res, logs, 'Audit activity logs retrieved');
    } catch (err) {
      next(err);
    }
  }
};

module.exports = auditLogController;

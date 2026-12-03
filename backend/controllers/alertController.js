/**
 * Alert Management Controller
 */

const alertModel = require('../models/alertModel');
const alertEngine = require('../services/alerts/alertEngine');
const { recordAudit } = require('../services/auditService');
const { AUDIT_MODULES, ROLES } = require('../config/constants');
const { successResponse, errorResponse } = require('../utils/response');

const alertController = {
  getAllAlerts: (req, res, next) => {
    try {
      const user = req.user;
      const filters = { ...req.query };

      // Department isolation
      if (user.role === ROLES.DEPARTMENT_ADMIN) {
        filters.department_id = user.department_id;
      } else if (user.role === ROLES.COLLEGE_ADMIN) {
        filters.college_id = user.college_id;
      }

      const alerts = alertModel.getAll(filters);
      return successResponse(res, alerts, 'Alerts retrieved');
    } catch (err) {
      next(err);
    }
  },

  getAlertById: (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const user = req.user;
      const alert = alertModel.getById(id);
      if (!alert) {
        return errorResponse(res, 'Alert not found', 404);
      }

      // Department isolation check
      if (user.role === ROLES.DEPARTMENT_ADMIN && alert.department_id !== user.department_id) {
        return errorResponse(
          res,
          '🚫 ACCESS RESTRICTED: You can only view your department\'s alerts.',
          403
        );
      }

      return successResponse(res, alert, 'Alert details retrieved');
    } catch (err) {
      next(err);
    }
  },

  triggerCheck: (req, res, next) => {
    try {
      const collegeId = req.user.college_id || 1;
      const results = alertEngine.evaluateAll(collegeId);
      return successResponse(res, results, 'Alert evaluation completed across departments');
    } catch (err) {
      next(err);
    }
  },

  resolveAlert: (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const user = req.user;
      const current = alertModel.getById(id);
      if (!current) {
        return errorResponse(res, 'Alert not found', 404);
      }

      // Department isolation check
      if (user.role === ROLES.DEPARTMENT_ADMIN && current.department_id !== user.department_id) {
        return errorResponse(
          res,
          '🚫 ACCESS RESTRICTED: You cannot resolve alerts for another department.',
          403
        );
      }

      const resolved = alertModel.resolve(id);

      recordAudit(req, {
        action: `Marked alert #${id} as resolved: "${current.title}"`,
        module: AUDIT_MODULES.ALERT,
        record_id: id,
        department_id: current.department_id,
        college_id: current.college_id
      });

      return successResponse(res, resolved, 'Alert marked as resolved');
    } catch (err) {
      next(err);
    }
  }
};

module.exports = alertController;

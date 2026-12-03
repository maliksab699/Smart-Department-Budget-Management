/**
 * Analytics & Intelligence Controller
 * Enforces strict isolation on college-wide analytics vs department analytics
 */

const analyticsService = require('../services/analytics/analyticsService');
const reportService = require('../services/reports/reportService');
const { ROLES } = require('../config/constants');
const { successResponse, errorResponse } = require('../utils/response');

const analyticsController = {
  /**
   * College-wide Analytics
   * STRICTLY RESTRICTED from Department Admins
   */
  getCollegeAnalytics: (req, res, next) => {
    try {
      const user = req.user;

      // Strict enforcement: Department Admin MUST NEVER access college-wide analytics
      if (user.role === ROLES.DEPARTMENT_ADMIN) {
        return errorResponse(
          res,
          '🚫 ACCESS RESTRICTED: Department administrators cannot access college-wide analytics.',
          403
        );
      }

      const collegeId = parseInt(req.params.id || req.query.college_id || user.college_id || '1', 10);
      const data = analyticsService.getCollegeAnalytics(collegeId);
      if (!data) {
        return errorResponse(res, 'College analytics not found', 404);
      }

      return successResponse(res, data, 'College analytics retrieved');
    } catch (err) {
      next(err);
    }
  },

  /**
   * Department Analytics
   * Strict department isolation: CSE can only access CSE analytics
   */
  getDepartmentAnalytics: (req, res, next) => {
    try {
      const user = req.user;
      let targetDeptId = parseInt(req.params.id || req.query.department_id, 10);

      if (user.role === ROLES.DEPARTMENT_ADMIN) {
        // Enforce user's own department
        if (targetDeptId && targetDeptId !== user.department_id) {
          return errorResponse(
            res,
            '🚫 ACCESS RESTRICTED: You can only access your department\'s analytics.',
            403
          );
        }
        targetDeptId = user.department_id;
      }

      if (!targetDeptId) {
        return errorResponse(res, 'Department ID is required', 400);
      }

      const data = analyticsService.getDepartmentAnalytics(targetDeptId);
      if (!data) {
        return errorResponse(res, 'Department analytics not found', 404);
      }

      return successResponse(res, data, 'Department analytics retrieved');
    } catch (err) {
      next(err);
    }
  },

  /**
   * Cost Optimisation Recommendations
   */
  getRecommendations: (req, res, next) => {
    try {
      const user = req.user;
      let deptId = req.query.department_id ? parseInt(req.query.department_id, 10) : null;

      if (user.role === ROLES.DEPARTMENT_ADMIN) {
        deptId = user.department_id;
      }

      const collegeId = user.college_id || 1;
      const recommendations = analyticsService.getCostOptimisationRecommendations(deptId, collegeId);

      return successResponse(res, recommendations, 'Cost optimisation recommendations retrieved');
    } catch (err) {
      next(err);
    }
  },

  /**
   * Financial Reports (JSON / CSV)
   */
  getReport: (req, res, next) => {
    try {
      const user = req.user;
      const type = req.query.type || (user.role === ROLES.DEPARTMENT_ADMIN ? 'department' : 'college');
      const format = req.query.format || 'json';

      if (type === 'college') {
        if (user.role === ROLES.DEPARTMENT_ADMIN) {
          return errorResponse(
            res,
            '🚫 ACCESS RESTRICTED: Department administrators cannot access college-wide reports.',
            403
          );
        }

        const report = reportService.generateCollegeReport(user.college_id || 1);

        if (format === 'csv') {
          const csvData = reportService.convertToCsv(report.department_allocations, [
            { key: 'code', label: 'Department Code' },
            { key: 'name', label: 'Department Name' },
            { key: 'allocated', label: 'Allocated' },
            { key: 'spent', label: 'Spent' },
            { key: 'remaining', label: 'Remaining' },
            { key: 'utilisation', label: 'Utilisation' },
            { key: 'status', label: 'Status' }
          ]);
          res.setHeader('Content-Type', 'text/csv');
          res.setHeader('Content-Disposition', 'attachment; filename="college_budget_report.csv"');
          return res.send(csvData);
        }

        return successResponse(res, report, 'College financial report generated');
      }

      // Department Report
      const deptId = user.role === ROLES.DEPARTMENT_ADMIN
        ? user.department_id
        : parseInt(req.query.department_id || '1', 10);

      const report = reportService.generateDepartmentReport(deptId);
      if (!report) {
        return errorResponse(res, 'Department not found', 404);
      }

      if (format === 'csv') {
        const csvData = reportService.convertToCsv(report.planned_vs_actual, [
          { key: 'category', label: 'Category' },
          { key: 'planned', label: 'Planned Amount' },
          { key: 'actual', label: 'Actual Spent' },
          { key: 'variance', label: 'Variance' },
          { key: 'status', label: 'Status' }
        ]);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${report.department.code}_report.csv"`);
        return res.send(csvData);
      }

      return successResponse(res, report, 'Department financial report generated');
    } catch (err) {
      next(err);
    }
  }
};

module.exports = analyticsController;

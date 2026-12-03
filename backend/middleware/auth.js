/**
 * Simple Workspace Authentication & RBAC Access Control Middleware
 * Implements strict server-side multi-tenant department isolation
 */

const userModel = require('../models/userModel');
const departmentModel = require('../models/departmentModel');
const { ROLES } = require('../config/constants');
const { errorResponse } = require('../utils/response');

/**
 * Resolves active workspace and user from database
 */
function authenticateUser(req, res, next) {
  try {
    const roleHeader = req.headers['x-workspace-role'] || req.query.workspace_role;
    const deptIdHeader = req.headers['x-department-id'] || req.query.department_id;
    const collegeIdHeader = req.headers['x-college-id'] || req.query.college_id || '1';
    const userIdHeader = req.headers['x-user-id'] || req.query.user_id;

    let user = null;

    if (userIdHeader) {
      user = userModel.getById(parseInt(userIdHeader, 10));
    }

    if (!user && roleHeader) {
      const normalizedRole = roleHeader.toUpperCase();
      const targetDeptId = deptIdHeader ? parseInt(deptIdHeader, 10) : null;
      const targetCollegeId = parseInt(collegeIdHeader, 10);

      user = userModel.getByRoleAndDept(normalizedRole, targetDeptId, targetCollegeId);
    }

    // Default fallback to College Admin for hackathon prototype convenience if no header provided
    if (!user) {
      user = userModel.getByUsername('college_admin');
    }

    if (!user) {
      return errorResponse(res, 'Authentication failed: User profile not found in database', 401);
    }

    // Attach resolved user and active workspace details
    req.user = {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      college_id: user.college_id,
      department_id: user.department_id,
      department_code: user.department_code || null,
      department_name: user.department_name || null,
      college_name: user.college_name || null
    };

    next();
  } catch (err) {
    return errorResponse(res, `Authentication error: ${err.message}`, 500);
  }
}

/**
 * Role-Based Access Control
 * Restricts access to specified roles
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'Unauthenticated request', 401);
    }

    if (allowedRoles.includes(req.user.role)) {
      return next();
    }

    return errorResponse(
      res,
      '🚫 ACCESS RESTRICTED: Insufficient role permissions for this resource.',
      403
    );
  };
}

/**
 * Enforces College Tenancy Access
 */
function requireCollegeAccess(req, res, next) {
  if (!req.user) {
    return errorResponse(res, 'Unauthenticated request', 401);
  }

  const targetCollegeId = parseInt(
    req.params.collegeId || req.params.id || req.query.college_id || req.body.college_id || '1',
    10
  );

  if (req.user.college_id && targetCollegeId !== req.user.college_id) {
    return errorResponse(
      res,
      '🚫 ACCESS RESTRICTED: You can only access your college\'s data.',
      403
    );
  }

  next();
}

/**
 * Strict Department Isolation Access Control
 * - COLLEGE_ADMIN: Allowed for all departments within own college
 * - DEPARTMENT_ADMIN: ONLY allowed to access its own department.
 *   Attempting to access another department's data returns 403.
 */
function requireDepartmentAccess(req, res, next) {
  if (!req.user) {
    return errorResponse(res, 'Unauthenticated request', 401);
  }

  // Extract requested department ID from various places
  const rawDeptId =
    req.params.departmentId ||
    (req.baseUrl.includes('/departments') && req.params.id ? req.params.id : null) ||
    req.query.department_id ||
    req.body.department_id;

  const targetDeptId = rawDeptId ? parseInt(rawDeptId, 10) : null;

  // If user is College Admin:
  if (req.user.role === ROLES.COLLEGE_ADMIN) {
    if (targetDeptId) {
      const dept = departmentModel.getById(targetDeptId);
      if (dept && dept.college_id !== req.user.college_id) {
        return errorResponse(
          res,
          '🚫 ACCESS RESTRICTED: This department does not belong to your college.',
          403
        );
      }
    }
    return next();
  }

  // If user is Department Admin:
  if (req.user.role === ROLES.DEPARTMENT_ADMIN) {
    const userDeptId = req.user.department_id;

    // If an explicit department ID is requested and differs from user's department:
    if (targetDeptId && targetDeptId !== userDeptId) {
      return errorResponse(
        res,
        '🚫 ACCESS RESTRICTED: You can only access your department\'s information.',
        403
      );
    }

    // Automatically enforce user's department ID in query and body to prevent data leaks
    req.query.department_id = userDeptId;
    if (req.body && req.method !== 'GET') {
      req.body.department_id = userDeptId;
    }

    return next();
  }

  return errorResponse(res, '🚫 ACCESS RESTRICTED: Unauthorized access.', 403);
}

module.exports = {
  authenticateUser,
  requireRole,
  requireCollegeAccess,
  requireDepartmentAccess
};

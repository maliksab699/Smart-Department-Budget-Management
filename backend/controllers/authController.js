/**
 * Auth & Workspace Controller
 * Manages user logins and role-workspace switching, saving details into the database
 */

const userModel = require('../models/userModel');
const collegeModel = require('../models/collegeModel');
const departmentModel = require('../models/departmentModel');
const { recordAudit } = require('../services/auditService');
const { AUDIT_MODULES, ROLES } = require('../config/constants');
const { successResponse, errorResponse } = require('../utils/response');

const authController = {
  /**
   * List all available workspaces for Member 1's RoleWorkspace Selector UI
   */
  getWorkspaces: (req, res, next) => {
    try {
      const colleges = collegeModel.getAll();
      const departments = departmentModel.getAll();
      const users = userModel.getAll();

      const workspaces = [
        {
          id: 'workspace_college_admin',
          role: ROLES.COLLEGE_ADMIN,
          label: 'College Admin',
          description: 'Full college-wide visibility, budgets, approvals & analytics',
          college_id: 1,
          college_name: colleges[0] ? colleges[0].name : 'Mysuru Institute of Technology',
          department_id: null,
          user: users.find((u) => u.role === ROLES.COLLEGE_ADMIN)
        },
        ...departments.map((dept) => ({
          id: `workspace_dept_${dept.code.toLowerCase()}`,
          role: ROLES.DEPARTMENT_ADMIN,
          label: dept.name,
          short_label: dept.code,
          description: `${dept.code} Department workspace (Isolated access)`,
          college_id: dept.college_id,
          department_id: dept.id,
          department_code: dept.code,
          department_name: dept.name,
          user: users.find((u) => u.department_id === dept.id)
        }))
      ];

      return successResponse(res, workspaces, 'Available demonstration workspaces');
    } catch (err) {
      next(err);
    }
  },

  /**
   * Switch/Select active workspace
   * Saves login details & timestamp into database `users` table
   */
  selectWorkspace: (req, res, next) => {
    try {
      const { role, department_id, college_id = 1, user_id, username } = req.body;

      let user = null;

      if (user_id) {
        user = userModel.getById(parseInt(user_id, 10));
      } else if (username) {
        user = userModel.getByUsername(username);
      } else if (role) {
        const deptId = department_id ? parseInt(department_id, 10) : null;
        user = userModel.getByRoleAndDept(role.toUpperCase(), deptId, parseInt(college_id, 10));
      }

      if (!user) {
        return errorResponse(res, 'Target workspace or user not found in database', 404);
      }

      // Save login timestamp into database
      const loginTime = userModel.updateLastLogin(user.id);
      user.last_login_at = loginTime;

      // Record audit log
      recordAudit(
        { user, ip: req.ip, headers: req.headers },
        {
          action: `User switched active workspace to ${user.role}${user.department_code ? ` (${user.department_code})` : ''}`,
          module: AUDIT_MODULES.AUTH,
          record_id: user.id,
          department_id: user.department_id,
          college_id: user.college_id
        }
      );

      return successResponse(
        res,
        {
          user,
          active_workspace: {
            role: user.role,
            college_id: user.college_id,
            department_id: user.department_id,
            department_code: user.department_code,
            headers: {
              'x-workspace-role': user.role,
              'x-department-id': user.department_id || '',
              'x-college-id': user.college_id || 1,
              'x-user-id': user.id
            }
          }
        },
        `Active workspace switched to ${user.full_name}`
      );
    } catch (err) {
      next(err);
    }
  },

  /**
   * Get current authenticated user profile & workspace
   */
  getCurrentUser: (req, res) => {
    return successResponse(res, req.user, 'Current active workspace user profile');
  },

  /**
   * Simple credential login
   * Verifies against users table and updates last_login_at in database
   */
  login: (req, res, next) => {
    try {
      const { username } = req.body;
      if (!username) {
        return errorResponse(res, 'Username is required', 400);
      }

      const DEMO_USERNAME_ALIASES = {
        college_admin_demo: 'college_admin',
        cse_admin: 'CSE-HOD',
        ece_admin: 'ECE-HOD',
        me_admin: 'ME-HOD',
        civil_admin: 'CE-HOD'
      };

      const normalizedInput = String(username).trim();
      let user = userModel.getByUsername(normalizedInput);
      if (!user) {
        const aliasTarget = DEMO_USERNAME_ALIASES[normalizedInput.toLowerCase()];
        if (aliasTarget) {
          user = userModel.getByUsername(aliasTarget);
        }
      }
      if (!user) {
        return errorResponse(res, 'User not found in database', 404);
      }

      // Update database login timestamp
      const loginTime = userModel.updateLastLogin(user.id);
      user.last_login_at = loginTime;

      // Record audit log
      recordAudit(
        { user, ip: req.ip, headers: req.headers },
        {
          action: `User logged in: ${user.username} (${user.role})`,
          module: AUDIT_MODULES.AUTH,
          record_id: user.id,
          department_id: user.department_id,
          college_id: user.college_id
        }
      );

      return successResponse(
        res,
        {
          user,
          headers: {
            'x-workspace-role': user.role,
            'x-department-id': user.department_id || '',
            'x-college-id': user.college_id || 1,
            'x-user-id': user.id
          }
        },
        `Logged in successfully as ${user.full_name}`
      );
    } catch (err) {
      next(err);
    }
  }
};

module.exports = authController;

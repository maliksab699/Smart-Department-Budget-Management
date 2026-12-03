/**
 * User Management Controller
 */

const userModel = require('../models/userModel');
const { recordAudit } = require('../services/auditService');
const { AUDIT_MODULES } = require('../config/constants');
const { successResponse, errorResponse } = require('../utils/response');

const userController = {
  getAllUsers: (req, res, next) => {
    try {
      const collegeId = req.user.college_id;
      const users = userModel.getAll(collegeId);
      return successResponse(res, users, 'Users retrieved successfully');
    } catch (err) {
      next(err);
    }
  },

  getUserById: (req, res, next) => {
    try {
      const user = userModel.getById(req.params.id);
      if (!user) {
        return errorResponse(res, 'User not found', 404);
      }
      return successResponse(res, user, 'User details retrieved');
    } catch (err) {
      next(err);
    }
  },

  createUser: (req, res, next) => {
    try {
      const { username, full_name, email, role, college_id, department_id } = req.body;

      const existing = userModel.getByUsername(username);
      if (existing) {
        return errorResponse(res, 'Username is already taken', 409);
      }

      const newUser = userModel.create({
        username,
        full_name,
        email,
        role,
        college_id: college_id || req.user.college_id || 1,
        department_id: department_id || null
      });

      recordAudit(req, {
        action: `Created user ${newUser.username} with role ${newUser.role}`,
        module: AUDIT_MODULES.USER,
        record_id: newUser.id,
        department_id: newUser.department_id,
        college_id: newUser.college_id
      });

      return successResponse(res, newUser, 'User created successfully', 201);
    } catch (err) {
      next(err);
    }
  },

  updateUser: (req, res, next) => {
    try {
      const id = req.params.id;
      const updated = userModel.update(id, req.body);
      if (!updated) {
        return errorResponse(res, 'User not found', 404);
      }

      recordAudit(req, {
        action: `Updated user profile: ${updated.username}`,
        module: AUDIT_MODULES.USER,
        record_id: id,
        department_id: updated.department_id,
        college_id: updated.college_id
      });

      return successResponse(res, updated, 'User updated successfully');
    } catch (err) {
      next(err);
    }
  },

  deleteUser: (req, res, next) => {
    try {
      const id = req.params.id;
      const user = userModel.getById(id);
      if (!user) {
        return errorResponse(res, 'User not found', 404);
      }

      userModel.delete(id);

      recordAudit(req, {
        action: `Deleted user: ${user.username}`,
        module: AUDIT_MODULES.USER,
        record_id: id,
        department_id: user.department_id,
        college_id: user.college_id
      });

      return successResponse(res, null, 'User deleted successfully');
    } catch (err) {
      next(err);
    }
  }
};

module.exports = userController;

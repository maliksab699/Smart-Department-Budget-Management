/**
 * Department Routes
 * Enforces strict department isolation for Department Admins
 */

const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/departmentController');
const { authenticateUser, requireRole, requireDepartmentAccess } = require('../middleware/auth');
const validation = require('../middleware/validation');
const { ROLES } = require('../config/constants');

router.use(authenticateUser);

router.get('/', departmentController.getAllDepartments);

router.get('/:id', validation.validateId('id'), requireDepartmentAccess, departmentController.getDepartmentById);

router.get(
  '/:id/summary',
  validation.validateId('id'),
  requireDepartmentAccess,
  departmentController.getDepartmentSummary
);

router.post(
  '/',
  requireRole(ROLES.COLLEGE_ADMIN),
  validation.requireFields('name', 'code'),
  departmentController.createDepartment
);

router.put(
  '/:id',
  validation.validateId('id'),
  requireRole(ROLES.COLLEGE_ADMIN),
  requireDepartmentAccess,
  departmentController.updateDepartment
);

router.delete(
  '/:id',
  validation.validateId('id'),
  requireRole(ROLES.COLLEGE_ADMIN),
  requireDepartmentAccess,
  departmentController.deleteDepartment
);

module.exports = router;

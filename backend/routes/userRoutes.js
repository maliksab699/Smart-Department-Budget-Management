/**
 * User Management Routes
 */

const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticateUser, requireRole } = require('../middleware/auth');
const validation = require('../middleware/validation');
const { ROLES } = require('../config/constants');

// Apply authentication to all user routes
router.use(authenticateUser);

router.get('/', requireRole(ROLES.COLLEGE_ADMIN), userController.getAllUsers);

router.get('/:id', validation.validateId('id'), userController.getUserById);

router.post(
  '/',
  requireRole(ROLES.COLLEGE_ADMIN),
  validation.requireFields('username', 'full_name', 'role'),
  validation.validateRole('role'),
  userController.createUser
);

router.put(
  '/:id',
  requireRole(ROLES.COLLEGE_ADMIN),
  validation.validateId('id'),
  userController.updateUser
);

router.delete(
  '/:id',
  requireRole(ROLES.COLLEGE_ADMIN),
  validation.validateId('id'),
  userController.deleteUser
);

module.exports = router;

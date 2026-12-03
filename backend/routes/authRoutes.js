/**
 * Auth & Workspace Routes
 */

const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateUser } = require('../middleware/auth');

router.get('/workspaces', authController.getWorkspaces);
router.post('/select-workspace', authController.selectWorkspace);
router.post('/login', authController.login);
router.get('/me', authenticateUser, authController.getCurrentUser);

module.exports = router;

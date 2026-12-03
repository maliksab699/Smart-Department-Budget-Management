/**
 * Alert Routes
 */

const express = require('express');
const router = express.Router();
const alertController = require('../controllers/alertController');
const { authenticateUser, requireRole } = require('../middleware/auth');
const validation = require('../middleware/validation');
const { ROLES } = require('../config/constants');

router.use(authenticateUser);

router.get('/', alertController.getAllAlerts);
router.get('/:id', validation.validateId('id'), alertController.getAlertById);
router.post('/check', requireRole(ROLES.COLLEGE_ADMIN), alertController.triggerCheck);
router.put('/:id/resolve', validation.validateId('id'), alertController.resolveAlert);

module.exports = router;

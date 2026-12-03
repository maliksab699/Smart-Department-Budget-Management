/**
 * Audit Log Routes
 */

const express = require('express');
const router = express.Router();
const auditLogController = require('../controllers/auditLogController');
const { authenticateUser } = require('../middleware/auth');

router.use(authenticateUser);

router.get('/', auditLogController.getAuditLogs);

module.exports = router;

/**
 * Analytics & Intelligence Routes
 */

const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticateUser, requireRole } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

router.use(authenticateUser);

// College-wide analytics: STRICTLY RESTRICTED to College Admin & Super Admin
router.get('/college', requireRole(ROLES.COLLEGE_ADMIN), analyticsController.getCollegeAnalytics);
router.get('/college/:id', requireRole(ROLES.COLLEGE_ADMIN), analyticsController.getCollegeAnalytics);

// Department analytics: Isolated per department
router.get('/department', analyticsController.getDepartmentAnalytics);
router.get('/department/:id', analyticsController.getDepartmentAnalytics);

// Cost optimisation recommendations
router.get('/recommendations', analyticsController.getRecommendations);

// Report generation (JSON/CSV)
router.get('/reports', analyticsController.getReport);

module.exports = router;

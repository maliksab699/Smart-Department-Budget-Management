/**
 * Main API Router
 * Aggregates all route modules under /api/v1
 */

const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const collegeRoutes = require('./collegeRoutes');
const departmentRoutes = require('./departmentRoutes');
const budgetRoutes = require('./budgetRoutes');
const expenseRoutes = require('./expenseRoutes');
const budgetRequestRoutes = require('./budgetRequestRoutes');
const alertRoutes = require('./alertRoutes');
const analyticsRoutes = require('./analyticsRoutes');
const auditLogRoutes = require('./auditLogRoutes');
const categoryRoutes = require('./categoryRoutes');

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/colleges', collegeRoutes);
router.use('/departments', departmentRoutes);
router.use('/budgets', budgetRoutes);
router.use('/expenses', expenseRoutes);
router.use('/budget-requests', budgetRequestRoutes);
router.use('/alerts', alertRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/audit-logs', auditLogRoutes);
router.use('/categories', categoryRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    status: 'HEALTHY',
    service: 'Smart College Department Budget Management API',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;

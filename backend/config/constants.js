/**
 * Application Constants
 * Smart College Department Budget Management System
 */

module.exports = {
  ROLES: {
    COLLEGE_ADMIN: 'COLLEGE_ADMIN',
    DEPARTMENT_ADMIN: 'DEPARTMENT_ADMIN'
  },

  BUDGET_STATUS: {
    ACTIVE: 'ACTIVE',
    CLOSED: 'CLOSED',
    ARCHIVED: 'ARCHIVED'
  },

  EXPENSE_STATUS: {
    PENDING: 'PENDING',
    APPROVED: 'APPROVED',
    REJECTED: 'REJECTED',
    PAID: 'PAID'
  },

  REQUEST_STATUS: {
    PENDING: 'PENDING',
    APPROVED: 'APPROVED',
    REJECTED: 'REJECTED'
  },

  ALERT_TYPES: {
    HEALTHY: 'HEALTHY',
    ATTENTION: 'ATTENTION',
    WARNING: 'WARNING',
    OVERSPENT: 'OVERSPENT',
    UNUSUAL_SPENDING: 'UNUSUAL_SPENDING',
    HIGH_SPENDING_RATE: 'HIGH_SPENDING_RATE',
    UNUSED_BUDGET: 'UNUSED_BUDGET'
  },

  ALERT_SEVERITY: {
    INFO: 'INFO',
    LOW: 'LOW',
    MEDIUM: 'MEDIUM',
    HIGH: 'HIGH',
    CRITICAL: 'CRITICAL'
  },

  AUDIT_MODULES: {
    AUTH: 'AUTH',
    USER: 'USER',
    COLLEGE: 'COLLEGE',
    DEPARTMENT: 'DEPARTMENT',
    BUDGET: 'BUDGET',
    EXPENSE: 'EXPENSE',
    BUDGET_REQUEST: 'BUDGET_REQUEST',
    ALERT: 'ALERT',
    ANALYTICS: 'ANALYTICS'
  },

  CATEGORIES: [
    'Infrastructure',
    'Equipment',
    'Laboratory',
    'Software',
    'Events',
    'Maintenance',
    'Training',
    'Research',
    'Travel',
    'Stationery',
    'Utilities',
    'Miscellaneous'
  ],

  UTILISATION_THRESHOLDS: {
    HEALTHY_MAX: 70,
    ATTENTION_MAX: 85,
    WARNING_MAX: 100
  }
};

export const ROLES = {
  COLLEGE_ADMIN: 'COLLEGE_ADMIN',
  DEPARTMENT_ADMIN: 'DEPARTMENT_ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
};

export const ROLE_LABELS = {
  COLLEGE_ADMIN: 'College Administrator (Dean / Principal)',
  DEPARTMENT_ADMIN: 'Department Head (HOD)',
  SUPER_ADMIN: 'Finance Trustee / Super Admin',
};

export const EXPENSE_CATEGORIES = [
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
  'Miscellaneous',
];

export const REQUEST_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  UNDER_REVIEW: 'UNDER_REVIEW',
};

export const BUDGET_HEALTH_STATUS = {
  NORMAL: 'NORMAL',      // 0 - 75%
  WARNING: 'WARNING',    // 75% - 90%
  CRITICAL: 'CRITICAL',  // 90% - 100%
  OVERSPENT: 'OVERSPENT' // > 100%
};

export const FISCAL_YEAR = '2025 - 2026';

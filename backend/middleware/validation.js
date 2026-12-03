/**
 * Validation Middleware
 * Validates amounts, dates, required fields, IDs, and roles
 */

const { ROLES } = require('../config/constants');
const { errorResponse } = require('../utils/response');

const validation = {
  /**
   * Validates that required fields exist and are non-empty
   */
  requireFields: (...fields) => {
    return (req, res, next) => {
      const missing = [];
      for (const field of fields) {
        const val = req.body[field];
        if (val === undefined || val === null || (typeof val === 'string' && val.trim() === '')) {
          missing.push(field);
        }
      }

      if (missing.length > 0) {
        return errorResponse(
          res,
          `Validation failed: Missing required field(s): ${missing.join(', ')}`,
          400,
          { missing_fields: missing }
        );
      }
      next();
    };
  },

  /**
   * Validates numeric amount is positive (> 0)
   */
  validateAmount: (fieldName = 'amount') => {
    return (req, res, next) => {
      const val = req.body[fieldName];
      if (val !== undefined && val !== null) {
        const num = Number(val);
        if (isNaN(num) || num <= 0) {
          return errorResponse(
            res,
            `Validation failed: Field '${fieldName}' must be a positive number greater than 0.`,
            400,
            { field: fieldName, value: val }
          );
        }
        req.body[fieldName] = num;
      }
      next();
    };
  },

  /**
   * Validates date format (YYYY-MM-DD or ISO)
   */
  validateDate: (fieldName = 'date') => {
    return (req, res, next) => {
      const val = req.body[fieldName];
      if (val !== undefined && val !== null) {
        const timestamp = Date.parse(val);
        if (isNaN(timestamp)) {
          return errorResponse(
            res,
            `Validation failed: Field '${fieldName}' must be a valid date (YYYY-MM-DD).`,
            400,
            { field: fieldName, value: val }
          );
        }
      }
      next();
    };
  },

  /**
   * Validates ID parameter in URL
   */
  validateId: (paramName = 'id') => {
    return (req, res, next) => {
      const idVal = req.params[paramName];
      const parsed = parseInt(idVal, 10);
      if (isNaN(parsed) || parsed <= 0) {
        return errorResponse(
          res,
          `Validation failed: URL parameter '${paramName}' must be a positive integer.`,
          400,
          { parameter: paramName, value: idVal }
        );
      }
      req.params[paramName] = parsed;
      next();
    };
  },

  /**
   * Validates user role
   */
  validateRole: (fieldName = 'role') => {
    return (req, res, next) => {
      const roleVal = req.body[fieldName];
      if (roleVal !== undefined && roleVal !== null) {
        const validRoles = Object.values(ROLES);
        if (!validRoles.includes(roleVal)) {
          return errorResponse(
            res,
            `Validation failed: Field '${fieldName}' must be one of: ${validRoles.join(', ')}.`,
            400,
            { field: fieldName, value: roleVal, allowed_roles: validRoles }
          );
        }
      }
      next();
    };
  }
};

module.exports = validation;

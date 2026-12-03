/**
 * Automatic Overspending & Alert Engine
 * Evaluates financial thresholds and creates/cleans alerts
 */

const alertModel = require('../../models/alertModel');
const departmentModel = require('../../models/departmentModel');
const budgetEngine = require('../budget/budgetEngine');
const { formatINR } = require('../../utils/currency');

const alertEngine = {
  /**
   * Evaluates department standing and synchronizes alert state
   */
  evaluateDepartment: (departmentId) => {
    const metrics = budgetEngine.calculateDepartmentMetrics(departmentId);
    if (!metrics) return null;

    const {
      college_id,
      department_name,
      allocated_budget,
      actual_expenditure,
      remaining_budget,
      utilisation_percentage,
      overspent_amount,
      status_level
    } = metrics;

    // Remove existing threshold alerts for this department to avoid stale duplicates
    alertModel.deleteByDeptAndType(departmentId, 'OVERSPENT');
    alertModel.deleteByDeptAndType(departmentId, 'WARNING');
    alertModel.deleteByDeptAndType(departmentId, 'ATTENTION');

    let triggeredAlert = null;

    if (status_level === 'OVERSPENT') {
      triggeredAlert = alertModel.create({
        college_id,
        department_id: departmentId,
        type: 'OVERSPENT',
        severity: 'CRITICAL',
        title: `🔴 BUDGET OVERSPENT: ${department_name}`,
        message: `Department has exceeded allocated budget by ${formatINR(overspent_amount)}. Total spent: ${formatINR(actual_expenditure)} against ${formatINR(allocated_budget)} allocated (${utilisation_percentage}%). Action required: Review non-essential expenditure immediately.`,
        metric_data: {
          allocated: allocated_budget,
          spent: actual_expenditure,
          overspent: overspent_amount,
          percentage: utilisation_percentage
        }
      });
    } else if (status_level === 'WARNING') {
      triggeredAlert = alertModel.create({
        college_id,
        department_id: departmentId,
        type: 'WARNING',
        severity: 'HIGH',
        title: `🟠 BUDGET WARNING: ${department_name}`,
        message: `⚠️ ${utilisation_percentage}% of the allocated budget has been utilised. Remaining buffer: ${formatINR(remaining_budget)}.`,
        metric_data: {
          allocated: allocated_budget,
          spent: actual_expenditure,
          remaining: remaining_budget,
          percentage: utilisation_percentage
        }
      });
    } else if (status_level === 'ATTENTION') {
      triggeredAlert = alertModel.create({
        college_id,
        department_id: departmentId,
        type: 'ATTENTION',
        severity: 'MEDIUM',
        title: `🟡 BUDGET ATTENTION: ${department_name}`,
        message: `Department has reached ${utilisation_percentage}% budget utilisation. Spend rate is accelerating.`,
        metric_data: {
          allocated: allocated_budget,
          spent: actual_expenditure,
          remaining: remaining_budget,
          percentage: utilisation_percentage
        }
      });
    }

    return {
      metrics,
      alert: triggeredAlert
    };
  },

  /**
   * Run full check across all departments of a college
   */
  evaluateAll: (collegeId = 1) => {
    const departments = departmentModel.getAll(collegeId);
    const results = [];
    for (const dept of departments) {
      results.push(alertEngine.evaluateDepartment(dept.id));
    }
    return results;
  }
};

module.exports = alertEngine;

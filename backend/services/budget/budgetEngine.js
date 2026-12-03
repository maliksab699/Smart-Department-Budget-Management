/**
 * Centralized Budget & Expenditure Engine
 * Member 3 & Member 2 core calculations
 */

const departmentModel = require('../../models/departmentModel');
const budgetModel = require('../../models/budgetModel');
const expenseModel = require('../../models/expenseModel');
const { formatINR } = require('../../utils/currency');

const budgetEngine = {
  /**
   * Recalculates full departmental standing
   */
  calculateDepartmentMetrics: (departmentId) => {
    const summary = departmentModel.getFinancialSummary(departmentId);
    if (!summary) return null;

    const allocated = summary.allocated_budget;
    const spent = summary.actual_expenditure;
    const planned = summary.planned_expenditure;
    const remaining = allocated - spent;
    const utilisationPct = allocated > 0 ? Number(((spent / allocated) * 100).toFixed(2)) : 0;
    const variance = spent - planned;
    const isOverspent = remaining < 0;
    const overspentAmount = isOverspent ? Math.abs(remaining) : 0;

    let statusLevel = 'HEALTHY';
    let statusColor = 'green';
    let statusEmoji = '🟢';

    if (utilisationPct > 100) {
      statusLevel = 'OVERSPENT';
      statusColor = 'red';
      statusEmoji = '🔴';
    } else if (utilisationPct >= 85) {
      statusLevel = 'WARNING';
      statusColor = 'orange';
      statusEmoji = '🟠';
    } else if (utilisationPct >= 70) {
      statusLevel = 'ATTENTION';
      statusColor = 'yellow';
      statusEmoji = '🟡';
    }

    return {
      ...summary,
      remaining_budget: remaining,
      utilisation_percentage: utilisationPct,
      variance,
      is_overspent: isOverspent,
      overspent_amount: overspentAmount,
      status_level: statusLevel,
      status_color: statusColor,
      status_emoji: statusEmoji,
      formatted: {
        allocated_budget: formatINR(allocated),
        actual_expenditure: formatINR(spent),
        planned_expenditure: formatINR(planned),
        remaining_budget: formatINR(remaining),
        variance: (variance >= 0 ? '+' : '-') + formatINR(Math.abs(variance)),
        overspent_amount: formatINR(overspentAmount),
        utilisation_percentage: `${utilisationPct}%`
      }
    };
  },

  /**
   * Planned vs Actual category analysis with variance
   */
  getPlannedVsActual: (departmentId) => {
    const rawCategories = budgetModel.getCategoryComparison(departmentId);

    return rawCategories.map((item) => {
      const planned = item.planned_amount || 0;
      const actual = item.actual_amount || 0;
      const variance = actual - planned;
      const diffPct = planned > 0 ? Number(((variance / planned) * 100).toFixed(2)) : 0;

      let status = 'Good';
      let statusColor = 'green';

      if (variance > 0) {
        if (diffPct > 20) {
          status = 'Critical Excess';
          statusColor = 'red';
        } else {
          status = 'High';
          statusColor = 'orange';
        }
      } else if (variance < 0 && Math.abs(diffPct) > 50) {
        status = 'Underutilised';
        statusColor = 'blue';
      }

      return {
        category_id: item.category_id,
        category: item.category_name,
        planned,
        actual,
        variance,
        variance_percentage: diffPct,
        utilisation_percentage: item.utilisation_pct,
        status,
        status_color: statusColor,
        formatted: {
          planned: formatINR(planned),
          actual: formatINR(actual),
          difference: (variance >= 0 ? '+' : '-') + formatINR(Math.abs(variance)),
          variance: formatINR(variance)
        }
      };
    });
  }
};

module.exports = budgetEngine;

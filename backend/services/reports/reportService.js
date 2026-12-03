/**
 * Financial Reports Generator Service
 * Generates College and Department Reports (JSON and CSV formats)
 */

const collegeModel = require('../../models/collegeModel');
const departmentModel = require('../../models/departmentModel');
const expenseModel = require('../../models/expenseModel');
const budgetModel = require('../../models/budgetModel');
const budgetEngine = require('../budget/budgetEngine');
const analyticsService = require('../analytics/analyticsService');
const { formatINR } = require('../../utils/currency');

const reportService = {
  /**
   * College Financial Report
   */
  generateCollegeReport: (collegeId = 1) => {
    const summary = collegeModel.getFinancialSummary(collegeId);
    const departments = departmentModel.getAll(collegeId);
    const deptMetrics = departments.map((d) => budgetEngine.calculateDepartmentMetrics(d.id));
    const recommendations = analyticsService.getCostOptimisationRecommendations(null, collegeId);

    return {
      title: 'College Annual Financial & Budget Utilisation Report',
      generated_at: new Date().toISOString(),
      college: {
        id: summary.college_id,
        name: summary.college_name,
        currency: summary.currency,
        financial_year: summary.financial_year
      },
      kpi_summary: {
        total_college_budget: formatINR(summary.total_college_budget),
        allocated_department_budget: formatINR(summary.total_allocated_budget),
        total_actual_expenditure: formatINR(summary.total_actual_expenditure),
        remaining_college_budget: formatINR(summary.remaining_college_budget),
        overall_utilisation_percentage: `${summary.overall_utilisation_percentage}%`,
        total_departments: summary.total_departments
      },
      department_allocations: deptMetrics.map((m) => ({
        code: m.department_code,
        name: m.department_name,
        allocated: m.formatted.allocated_budget,
        spent: m.formatted.actual_expenditure,
        remaining: m.formatted.remaining_budget,
        utilisation: m.formatted.utilisation_percentage,
        status: m.status_level
      })),
      recommendations: recommendations.map((r) => ({
        title: r.title,
        severity: r.severity,
        message: r.message,
        potential_savings: r.potential_savings
      }))
    };
  },

  /**
   * Department Financial Report
   */
  generateDepartmentReport: (departmentId) => {
    const metrics = budgetEngine.calculateDepartmentMetrics(departmentId);
    if (!metrics) return null;

    const plannedVsActual = budgetEngine.getPlannedVsActual(departmentId);
    const expenses = expenseModel.getAll({ department_id: departmentId });
    const recommendations = analyticsService.getCostOptimisationRecommendations(departmentId);

    return {
      title: `Department Financial Report - ${metrics.department_name}`,
      generated_at: new Date().toISOString(),
      department: {
        id: metrics.department_id,
        name: metrics.department_name,
        code: metrics.department_code,
        college: metrics.college_name
      },
      summary: metrics.formatted,
      planned_vs_actual: plannedVsActual.map((p) => ({
        category: p.category,
        planned: p.formatted.planned,
        actual: p.formatted.actual,
        variance: p.formatted.difference,
        status: p.status
      })),
      recent_expenses: expenses.slice(0, 10).map((e) => ({
        id: e.id,
        date: e.date,
        category: e.category_name,
        description: e.description,
        amount: formatINR(e.amount),
        vendor: e.vendor || 'N/A'
      })),
      recommendations: recommendations.map((r) => ({
        title: r.title,
        message: r.message,
        potential_savings: r.potential_savings
      }))
    };
  },

  /**
   * Convert data array to CSV string
   */
  convertToCsv: (rows, headers) => {
    if (!rows || rows.length === 0) return '';
    const headerLine = headers.map((h) => `"${h.label}"`).join(',');
    const bodyLines = rows.map((row) => {
      return headers
        .map((h) => {
          let val = row[h.key];
          if (val === null || val === undefined) val = '';
          val = String(val).replace(/"/g, '""');
          return `"${val}"`;
        })
        .join(',');
    });
    return [headerLine, ...bodyLines].join('\n');
  }
};

module.exports = reportService;

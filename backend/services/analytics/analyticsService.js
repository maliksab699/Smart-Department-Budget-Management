/**
 * Analytics & Financial Intelligence Service
 * Powers College & Department Dashboards and Cost Optimisation
 */

const collegeModel = require('../../models/collegeModel');
const departmentModel = require('../../models/departmentModel');
const budgetModel = require('../../models/budgetModel');
const expenseModel = require('../../models/expenseModel');
const budgetRequestModel = require('../../models/budgetRequestModel');
const budgetEngine = require('../budget/budgetEngine');
const { formatINR } = require('../../utils/currency');

const analyticsService = {
  /**
   * College Admin Dashboard Analytics
   */
  getCollegeAnalytics: (collegeId = 1) => {
    const summary = collegeModel.getFinancialSummary(collegeId);
    if (!summary) return null;

    const departments = departmentModel.getAll(collegeId);
    const deptMetrics = departments.map((d) => budgetEngine.calculateDepartmentMetrics(d.id));

    // Department counts by status
    const overspentCount = deptMetrics.filter((m) => m.status_level === 'OVERSPENT').length;
    const warningCount = deptMetrics.filter((m) => m.status_level === 'WARNING').length;
    const attentionCount = deptMetrics.filter((m) => m.status_level === 'ATTENTION').length;
    const nearLimitCount = warningCount + attentionCount;

    // Pending requests across college
    const allRequests = budgetRequestModel.getAll({ college_id: collegeId, status: 'PENDING' });

    // Chart 1: Department Budget Utilisation
    const utilisationChart = deptMetrics.map((m) => ({
      department_id: m.department_id,
      department: m.department_code,
      name: m.department_name,
      allocated: m.allocated_budget,
      spent: m.actual_expenditure,
      utilisation_percentage: m.utilisation_percentage,
      status: m.status_level,
      status_color: m.status_color
    }));

    // Chart 2: Planned vs Actual by Department
    const plannedVsActualChart = deptMetrics.map((m) => ({
      department: m.department_code,
      name: m.department_name,
      planned: m.planned_expenditure,
      actual: m.actual_expenditure,
      variance: m.variance
    }));

    // Chart 3: Monthly College Expenditure
    const monthlySpending = expenseModel.getMonthlyBreakdown(null, collegeId);

    // Chart 4: Category-wise Spending
    const categorySpending = expenseModel.getCategoryBreakdown(null, collegeId);

    // Chart 5: Department Spending Comparison
    const departmentComparison = deptMetrics.map((m) => ({
      department: m.department_code,
      allocated: m.allocated_budget,
      spent: m.actual_expenditure,
      remaining: m.remaining_budget
    }));

    return {
      kpis: {
        total_college_budget: summary.total_college_budget,
        allocated_department_budget: summary.total_allocated_budget,
        total_expenditure: summary.total_actual_expenditure,
        remaining_budget: summary.remaining_college_budget,
        overall_utilisation_percentage: summary.overall_utilisation_percentage,
        total_departments: summary.total_departments,
        departments_near_limit: nearLimitCount,
        overspent_departments: overspentCount,
        pending_budget_requests: allRequests.length,
        formatted: {
          total_college_budget: formatINR(summary.total_college_budget),
          allocated_department_budget: formatINR(summary.total_allocated_budget),
          total_expenditure: formatINR(summary.total_actual_expenditure),
          remaining_budget: formatINR(summary.remaining_college_budget),
          overall_utilisation_percentage: `${summary.overall_utilisation_percentage}%`
        }
      },
      charts: {
        department_utilisation: utilisationChart,
        planned_vs_actual: plannedVsActualChart,
        monthly_expenditure: monthlySpending,
        category_expenditure: categorySpending,
        department_comparison: departmentComparison
      }
    };
  },

  /**
   * Department Dashboard Analytics (Isolated)
   */
  getDepartmentAnalytics: (departmentId) => {
    const metrics = budgetEngine.calculateDepartmentMetrics(departmentId);
    if (!metrics) return null;

    const plannedVsActual = budgetEngine.getPlannedVsActual(departmentId);
    const monthlySpending = expenseModel.getMonthlyBreakdown(departmentId);
    const categorySpending = expenseModel.getCategoryBreakdown(departmentId);
    const pendingRequests = budgetRequestModel.getAll({ department_id: departmentId, status: 'PENDING' });

    return {
      kpis: {
        allocated_budget: metrics.allocated_budget,
        planned_expenditure: metrics.planned_expenditure,
        actual_expenditure: metrics.actual_expenditure,
        remaining_budget: metrics.remaining_budget,
        utilisation_percentage: metrics.utilisation_percentage,
        status_level: metrics.status_level,
        status_color: metrics.status_color,
        is_overspent: metrics.is_overspent,
        overspent_amount: metrics.overspent_amount,
        pending_requests_count: pendingRequests.length,
        formatted: metrics.formatted
      },
      charts: {
        planned_vs_actual: plannedVsActual,
        monthly_expenditure: monthlySpending,
        category_spending: categorySpending,
        budget_summary: {
          allocated: metrics.allocated_budget,
          spent: metrics.actual_expenditure,
          remaining: metrics.remaining_budget,
          utilisation: metrics.utilisation_percentage
        }
      }
    };
  },

  /**
   * Cost Optimisation Recommendation Engine
   * Evaluates actual expenditure data across departments
   */
  getCostOptimisationRecommendations: (departmentId = null, collegeId = 1) => {
    const recommendations = [];

    const depts = departmentId
      ? [departmentModel.getById(departmentId)]
      : departmentModel.getAll(collegeId);

    for (const dept of depts) {
      if (!dept) continue;
      const metrics = budgetEngine.calculateDepartmentMetrics(dept.id);
      const comparison = budgetEngine.getPlannedVsActual(dept.id);
      const categories = expenseModel.getCategoryBreakdown(dept.id);

      // 1. High Equipment Spending Check
      const equipCat = comparison.find((c) => c.category === 'Equipment');
      if (equipCat && equipCat.variance_percentage > 20) {
        recommendations.push({
          department_id: dept.id,
          department_name: dept.name,
          category: 'Equipment',
          severity: 'HIGH',
          title: `High Equipment Spending in ${dept.code}`,
          message: `Equipment expenditure is ${equipCat.variance_percentage}% above planned spending (${equipCat.formatted.actual} vs ${equipCat.formatted.planned}). Review procurement pricing and negotiate educational vendor tier.`,
          potential_savings: formatINR(equipCat.variance * 0.15)
        });
      }

      // 2. Concentrated Spending Check (>40% of all dept expenses in single category)
      if (categories.length > 0 && metrics.actual_expenditure > 0) {
        const highestCat = categories[0];
        const concentrationPct = Number(((highestCat.total_spent / metrics.actual_expenditure) * 100).toFixed(1));
        if (concentrationPct >= 40) {
          recommendations.push({
            department_id: dept.id,
            department_name: dept.name,
            category: highestCat.category_name,
            severity: 'MEDIUM',
            title: `Concentrated Spending in ${highestCat.category_name}`,
            message: `${concentrationPct}% of ${dept.code} expenditure is concentrated in ${highestCat.category_name} (${formatINR(highestCat.total_spent)}). Review whether expenditure can be diversified or phased across quarters.`,
            potential_savings: 'Resource leveling'
          });
        }
      }

      // 3. Unused Budget with limited time in year
      if (metrics.utilisation_percentage < 50 && metrics.remaining_budget > 1000000) {
        recommendations.push({
          department_id: dept.id,
          department_name: dept.name,
          category: 'Budget Planning',
          severity: 'LOW',
          title: `Unused Budget in ${dept.code}`,
          message: `${formatINR(metrics.remaining_budget)} remains unused (${100 - metrics.utilisation_percentage}% unutilised). Ensure timely procurement of essential lab hardware before year-end lapsing.`,
          potential_savings: 'Budget reallocation'
        });
      }

      // 4. Overspent Department Action
      if (metrics.is_overspent) {
        recommendations.push({
          department_id: dept.id,
          department_name: dept.name,
          category: 'Budget Control',
          severity: 'CRITICAL',
          title: `Budget Deficit in ${dept.code}`,
          message: `${dept.code} has overspent by ${formatINR(metrics.overspent_amount)}. Institute immediate freeze on non-urgent discretionary purchases and review pending budget request submissions.`,
          potential_savings: formatINR(metrics.overspent_amount)
        });
      }
    }

    return recommendations;
  }
};

module.exports = analyticsService;

/**
 * College Model
 */

const { getDb } = require('../config/db');

const collegeModel = {
  getAll: () => {
    const db = getDb();
    return db.prepare(`SELECT * FROM colleges ORDER BY id ASC`).all();
  },

  getById: (id) => {
    const db = getDb();
    return db.prepare(`SELECT * FROM colleges WHERE id = ?`).get(id);
  },

  getByCode: (code) => {
    const db = getDb();
    return db.prepare(`SELECT * FROM colleges WHERE code = ?`).get(code);
  },

  create: (data) => {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO colleges (name, code, total_budget, currency, financial_year)
      VALUES (?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      data.name,
      data.code,
      data.total_budget || 0,
      data.currency || 'INR',
      data.financial_year || '2026-2027'
    );
    return collegeModel.getById(info.lastInsertRowid);
  },

  update: (id, data) => {
    const db = getDb();
    const current = collegeModel.getById(id);
    if (!current) return null;

    db.prepare(`
      UPDATE colleges
      SET name = ?, code = ?, total_budget = ?, currency = ?, financial_year = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      data.name || current.name,
      data.code || current.code,
      data.total_budget !== undefined ? data.total_budget : current.total_budget,
      data.currency || current.currency,
      data.financial_year || current.financial_year,
      id
    );
    return collegeModel.getById(id);
  },

  getFinancialSummary: (collegeId) => {
    const db = getDb();
    const college = collegeModel.getById(collegeId);
    if (!college) return null;

    // Allocated to departments
    const deptAllocated = db.prepare(`
      SELECT COALESCE(SUM(allocated_budget), 0) as total_allocated,
             COUNT(id) as total_departments
      FROM departments
      WHERE college_id = ?
    `).get(collegeId);

    // Total actual expenditure across all departments of this college
    const totalSpent = db.prepare(`
      SELECT COALESCE(SUM(e.amount), 0) as total_spent
      FROM expenses e
      JOIN departments d ON e.department_id = d.id
      WHERE d.college_id = ? AND e.status = 'APPROVED'
    `).get(collegeId);

    // Total planned amount across all budgets
    const totalPlanned = db.prepare(`
      SELECT COALESCE(SUM(b.planned_amount), 0) as total_planned
      FROM budgets b
      JOIN departments d ON b.department_id = d.id
      WHERE d.college_id = ? AND b.status = 'ACTIVE'
    `).get(collegeId);

    const allocated = deptAllocated.total_allocated || 0;
    const spent = totalSpent.total_spent || 0;
    const planned = totalPlanned.total_planned || 0;
    const totalBudget = college.total_budget || 0;
    const remaining = totalBudget - spent;
    const utilisationPct = allocated > 0 ? Number(((spent / allocated) * 100).toFixed(2)) : 0;

    return {
      college_id: college.id,
      college_name: college.name,
      currency: college.currency,
      financial_year: college.financial_year,
      total_college_budget: totalBudget,
      total_allocated_budget: allocated,
      total_planned_expenditure: planned,
      total_actual_expenditure: spent,
      remaining_college_budget: remaining,
      overall_utilisation_percentage: utilisationPct,
      total_departments: deptAllocated.total_departments || 0
    };
  }
};

module.exports = collegeModel;

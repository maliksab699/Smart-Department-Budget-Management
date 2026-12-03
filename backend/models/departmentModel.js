/**
 * Department Model
 */

const { getDb } = require('../config/db');

const departmentModel = {
  getAll: (collegeId = null) => {
    const db = getDb();
    if (collegeId) {
      return db.prepare(`
        SELECT d.*, c.name as college_name,
               (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE department_id = d.id AND status = 'APPROVED') as total_spent,
               (SELECT COALESCE(SUM(planned_amount), 0) FROM budgets WHERE department_id = d.id AND status = 'ACTIVE') as total_planned
        FROM departments d
        JOIN colleges c ON d.college_id = c.id
        WHERE d.college_id = ?
        ORDER BY d.id ASC
      `).all(collegeId);
    }
    return db.prepare(`
      SELECT d.*, c.name as college_name,
             (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE department_id = d.id AND status = 'APPROVED') as total_spent,
             (SELECT COALESCE(SUM(planned_amount), 0) FROM budgets WHERE department_id = d.id AND status = 'ACTIVE') as total_planned
      FROM departments d
      JOIN colleges c ON d.college_id = c.id
      ORDER BY d.id ASC
    `).all();
  },

  getById: (id) => {
    const db = getDb();
    return db.prepare(`
      SELECT d.*, c.name as college_name
      FROM departments d
      JOIN colleges c ON d.college_id = c.id
      WHERE d.id = ?
    `).get(id);
  },

  getByCode: (code, collegeId = null) => {
    const db = getDb();
    if (collegeId) {
      return db.prepare(`SELECT * FROM departments WHERE UPPER(code) = UPPER(?) AND college_id = ?`).get(code, collegeId);
    }
    return db.prepare(`SELECT * FROM departments WHERE UPPER(code) = UPPER(?)`).get(code);
  },

  create: (data) => {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO departments (college_id, name, code, description, allocated_budget)
      VALUES (?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      data.college_id,
      data.name,
      data.code.toUpperCase(),
      data.description || null,
      data.allocated_budget || 0
    );
    return departmentModel.getById(info.lastInsertRowid);
  },

  update: (id, data) => {
    const db = getDb();
    const current = departmentModel.getById(id);
    if (!current) return null;

    db.prepare(`
      UPDATE departments
      SET name = ?, code = ?, description = ?, allocated_budget = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      data.name || current.name,
      data.code ? data.code.toUpperCase() : current.code,
      data.description !== undefined ? data.description : current.description,
      data.allocated_budget !== undefined ? data.allocated_budget : current.allocated_budget,
      id
    );
    return departmentModel.getById(id);
  },

  updateAllocatedBudget: (id, newAmount) => {
    const db = getDb();
    db.prepare(`
      UPDATE departments
      SET allocated_budget = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(newAmount, id);
    return departmentModel.getById(id);
  },

  delete: (id) => {
    const db = getDb();
    return db.prepare(`DELETE FROM departments WHERE id = ?`).run(id);
  },

  getFinancialSummary: (departmentId) => {
    const db = getDb();
    const dept = departmentModel.getById(departmentId);
    if (!dept) return null;

    const actualSpentRow = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total_spent,
             COUNT(id) as total_expense_count
      FROM expenses
      WHERE department_id = ? AND status = 'APPROVED'
    `).get(departmentId);

    const plannedRow = db.prepare(`
      SELECT COALESCE(SUM(planned_amount), 0) as total_planned,
             COALESCE(SUM(allocated_amount), 0) as total_category_allocated
      FROM budgets
      WHERE department_id = ? AND status = 'ACTIVE'
    `).get(departmentId);

    const pendingRequestsRow = db.prepare(`
      SELECT COUNT(id) as pending_count,
             COALESCE(SUM(requested_amount), 0) as pending_amount
      FROM budget_requests
      WHERE department_id = ? AND status = 'PENDING'
    `).get(departmentId);

    const allocated = Number(dept.allocated_budget) || 0;
    const spent = Number(actualSpentRow.total_spent) || 0;
    const planned = Number(plannedRow.total_planned) || 0;
    const remaining = allocated - spent;
    const utilisationPct = allocated > 0 ? Number(((spent / allocated) * 100).toFixed(2)) : 0;
    const variance = spent - planned;

    let statusLevel = 'HEALTHY';
    if (utilisationPct > 100) {
      statusLevel = 'OVERSPENT';
    } else if (utilisationPct >= 85) {
      statusLevel = 'WARNING';
    } else if (utilisationPct >= 70) {
      statusLevel = 'ATTENTION';
    }

    return {
      department_id: dept.id,
      department_name: dept.name,
      department_code: dept.code,
      college_id: dept.college_id,
      college_name: dept.college_name,
      allocated_budget: allocated,
      planned_expenditure: planned,
      actual_expenditure: spent,
      remaining_budget: remaining,
      utilisation_percentage: utilisationPct,
      variance,
      status_level: statusLevel,
      expense_count: actualSpentRow.total_expense_count || 0,
      pending_requests_count: pendingRequestsRow.pending_count || 0,
      pending_requests_amount: pendingRequestsRow.pending_amount || 0
    };
  }
};

module.exports = departmentModel;

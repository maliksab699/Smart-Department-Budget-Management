/**
 * Budget Model
 */

const { getDb } = require('../config/db');

const budgetModel = {
  getAll: (filters = {}) => {
    const db = getDb();
    let sql = `
      SELECT b.*,
             d.name as department_name, d.code as department_code, d.college_id,
             c.name as category_name,
             (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE budget_id = b.id AND status = 'APPROVED') as actual_spent
      FROM budgets b
      JOIN departments d ON b.department_id = d.id
      JOIN categories c ON b.category_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.department_id) {
      sql += ` AND b.department_id = ?`;
      params.push(filters.department_id);
    }
    if (filters.college_id) {
      sql += ` AND d.college_id = ?`;
      params.push(filters.college_id);
    }
    if (filters.financial_year) {
      sql += ` AND b.financial_year = ?`;
      params.push(filters.financial_year);
    }
    if (filters.category_id) {
      sql += ` AND b.category_id = ?`;
      params.push(filters.category_id);
    }
    if (filters.status) {
      sql += ` AND b.status = ?`;
      params.push(filters.status);
    }

    sql += ` ORDER BY b.id ASC`;
    return db.prepare(sql).all(...params);
  },

  getById: (id) => {
    const db = getDb();
    return db.prepare(`
      SELECT b.*,
             d.name as department_name, d.code as department_code, d.college_id,
             c.name as category_name,
             (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE budget_id = b.id AND status = 'APPROVED') as actual_spent
      FROM budgets b
      JOIN departments d ON b.department_id = d.id
      JOIN categories c ON b.category_id = c.id
      WHERE b.id = ?
    `).get(id);
  },

  getByDeptAndCategory: (deptId, categoryId, financialYear = '2026-2027') => {
    const db = getDb();
    return db.prepare(`
      SELECT b.*, c.name as category_name
      FROM budgets b
      JOIN categories c ON b.category_id = c.id
      WHERE b.department_id = ? AND b.category_id = ? AND b.financial_year = ?
    `).get(deptId, categoryId, financialYear);
  },

  create: (data) => {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO budgets (
        department_id, category_id, financial_year, allocated_amount, planned_amount,
        start_date, end_date, description, status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      data.department_id,
      data.category_id,
      data.financial_year || '2026-2027',
      data.allocated_amount || 0,
      data.planned_amount || 0,
      data.start_date || '2026-04-01',
      data.end_date || '2027-03-31',
      data.description || null,
      data.status || 'ACTIVE'
    );
    return budgetModel.getById(info.lastInsertRowid);
  },

  update: (id, data) => {
    const db = getDb();
    const current = budgetModel.getById(id);
    if (!current) return null;

    db.prepare(`
      UPDATE budgets
      SET category_id = ?, financial_year = ?, allocated_amount = ?, planned_amount = ?,
          start_date = ?, end_date = ?, description = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      data.category_id !== undefined ? data.category_id : current.category_id,
      data.financial_year || current.financial_year,
      data.allocated_amount !== undefined ? data.allocated_amount : current.allocated_amount,
      data.planned_amount !== undefined ? data.planned_amount : current.planned_amount,
      data.start_date || current.start_date,
      data.end_date || current.end_date,
      data.description !== undefined ? data.description : current.description,
      data.status || current.status,
      id
    );
    return budgetModel.getById(id);
  },

  delete: (id) => {
    const db = getDb();
    return db.prepare(`DELETE FROM budgets WHERE id = ?`).run(id);
  },

  getCategoryComparison: (departmentId) => {
    const db = getDb();
    return db.prepare(`
      SELECT c.id as category_id,
             c.name as category_name,
             COALESCE(b.planned_amount, 0) as planned_amount,
             COALESCE(b.allocated_amount, 0) as allocated_amount,
             COALESCE(SUM(e.amount), 0) as actual_amount,
             (COALESCE(SUM(e.amount), 0) - COALESCE(b.planned_amount, 0)) as variance,
             CASE
               WHEN COALESCE(b.allocated_amount, 0) > 0 THEN
                 ROUND((COALESCE(SUM(e.amount), 0) / b.allocated_amount) * 100, 2)
               ELSE 0
             END as utilisation_pct
      FROM categories c
      LEFT JOIN budgets b ON b.category_id = c.id AND b.department_id = ? AND b.status = 'ACTIVE'
      LEFT JOIN expenses e ON e.category_id = c.id AND e.department_id = ? AND e.status = 'APPROVED'
      GROUP BY c.id, c.name, b.planned_amount, b.allocated_amount
      HAVING planned_amount > 0 OR actual_amount > 0
      ORDER BY actual_amount DESC
    `).all(departmentId, departmentId);
  }
};

module.exports = budgetModel;

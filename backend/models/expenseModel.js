/**
 * Expense Model
 */

const { getDb } = require('../config/db');

const expenseModel = {
  getAll: (filters = {}) => {
    const db = getDb();
    let sql = `
      SELECT e.*,
             d.name as department_name, d.code as department_code, d.college_id,
             c.name as category_name,
             u.full_name as created_by_name
      FROM expenses e
      JOIN departments d ON e.department_id = d.id
      JOIN categories c ON e.category_id = c.id
      LEFT JOIN users u ON e.created_by = u.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.department_id) {
      sql += ` AND e.department_id = ?`;
      params.push(filters.department_id);
    }
    if (filters.college_id) {
      sql += ` AND d.college_id = ?`;
      params.push(filters.college_id);
    }
    if (filters.category_id) {
      sql += ` AND e.category_id = ?`;
      params.push(filters.category_id);
    }
    if (filters.status) {
      sql += ` AND e.status = ?`;
      params.push(filters.status);
    }
    if (filters.start_date) {
      sql += ` AND e.date >= ?`;
      params.push(filters.start_date);
    }
    if (filters.end_date) {
      sql += ` AND e.date <= ?`;
      params.push(filters.end_date);
    }
    if (filters.search) {
      sql += ` AND (e.description LIKE ? OR e.vendor LIKE ?)`;
      params.push(`%${filters.search}%`, `%${filters.search}%`);
    }

    sql += ` ORDER BY e.date DESC, e.id DESC`;

    if (filters.limit) {
      sql += ` LIMIT ?`;
      params.push(Number(filters.limit));
      if (filters.offset) {
        sql += ` OFFSET ?`;
        params.push(Number(filters.offset));
      }
    }

    return db.prepare(sql).all(...params);
  },

  getById: (id) => {
    const db = getDb();
    return db.prepare(`
      SELECT e.*,
             d.name as department_name, d.code as department_code, d.college_id,
             c.name as category_name,
             u.full_name as created_by_name
      FROM expenses e
      JOIN departments d ON e.department_id = d.id
      JOIN categories c ON e.category_id = c.id
      LEFT JOIN users u ON e.created_by = u.id
      WHERE e.id = ?
    `).get(id);
  },

  create: (data) => {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO expenses (
        department_id, category_id, budget_id, description, amount,
        date, vendor, payment_method, receipt_url, status, created_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      data.department_id,
      data.category_id,
      data.budget_id || null,
      data.description,
      data.amount,
      data.date,
      data.vendor || null,
      data.payment_method || 'Bank Transfer',
      data.receipt_url || null,
      data.status || 'APPROVED',
      data.created_by || null
    );
    return expenseModel.getById(info.lastInsertRowid);
  },

  update: (id, data) => {
    const db = getDb();
    const current = expenseModel.getById(id);
    if (!current) return null;

    db.prepare(`
      UPDATE expenses
      SET category_id = ?, budget_id = ?, description = ?, amount = ?,
          date = ?, vendor = ?, payment_method = ?, receipt_url = ?, status = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      data.category_id !== undefined ? data.category_id : current.category_id,
      data.budget_id !== undefined ? data.budget_id : current.budget_id,
      data.description || current.description,
      data.amount !== undefined ? data.amount : current.amount,
      data.date || current.date,
      data.vendor !== undefined ? data.vendor : current.vendor,
      data.payment_method || current.payment_method,
      data.receipt_url !== undefined ? data.receipt_url : current.receipt_url,
      data.status || current.status,
      id
    );
    return expenseModel.getById(id);
  },

  delete: (id) => {
    const db = getDb();
    return db.prepare(`DELETE FROM expenses WHERE id = ?`).run(id);
  },

  getMonthlyBreakdown: (deptId = null, collegeId = null) => {
    const db = getDb();
    let sql = `
      SELECT strftime('%Y-%m', date) as month,
             COALESCE(SUM(amount), 0) as total_spent,
             COUNT(id) as expense_count
      FROM expenses
      WHERE status = 'APPROVED'
    `;
    const params = [];

    if (deptId) {
      sql += ` AND department_id = ?`;
      params.push(deptId);
    } else if (collegeId) {
      sql += ` AND department_id IN (SELECT id FROM departments WHERE college_id = ?)`;
      params.push(collegeId);
    }

    sql += ` GROUP BY strftime('%Y-%m', date) ORDER BY month ASC`;
    return db.prepare(sql).all(...params);
  },

  getCategoryBreakdown: (deptId = null, collegeId = null) => {
    const db = getDb();
    let sql = `
      SELECT c.id as category_id,
             c.name as category_name,
             COALESCE(SUM(e.amount), 0) as total_spent,
             COUNT(e.id) as expense_count
      FROM categories c
      JOIN expenses e ON e.category_id = c.id AND e.status = 'APPROVED'
      JOIN departments d ON e.department_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (deptId) {
      sql += ` AND e.department_id = ?`;
      params.push(deptId);
    } else if (collegeId) {
      sql += ` AND d.college_id = ?`;
      params.push(collegeId);
    }

    sql += ` GROUP BY c.id, c.name ORDER BY total_spent DESC`;
    return db.prepare(sql).all(...params);
  }
};

module.exports = expenseModel;

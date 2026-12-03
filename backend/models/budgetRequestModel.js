/**
 * Budget Request Model
 */

const { getDb } = require('../config/db');

const budgetRequestModel = {
  getAll: (filters = {}) => {
    const db = getDb();
    let sql = `
      SELECT br.*,
             d.name as department_name, d.code as department_code, d.college_id,
             c.name as category_name,
             req.full_name as requested_by_name,
             rev.full_name as reviewed_by_name
      FROM budget_requests br
      JOIN departments d ON br.department_id = d.id
      JOIN categories c ON br.category_id = c.id
      LEFT JOIN users req ON br.requested_by = req.id
      LEFT JOIN users rev ON br.reviewed_by = rev.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.department_id) {
      sql += ` AND br.department_id = ?`;
      params.push(filters.department_id);
    }
    if (filters.college_id) {
      sql += ` AND d.college_id = ?`;
      params.push(filters.college_id);
    }
    if (filters.status) {
      sql += ` AND br.status = ?`;
      params.push(filters.status);
    }

    sql += ` ORDER BY br.id DESC`;
    return db.prepare(sql).all(...params);
  },

  getById: (id) => {
    const db = getDb();
    return db.prepare(`
      SELECT br.*,
             d.name as department_name, d.code as department_code, d.college_id,
             c.name as category_name,
             req.full_name as requested_by_name,
             rev.full_name as reviewed_by_name
      FROM budget_requests br
      JOIN departments d ON br.department_id = d.id
      JOIN categories c ON br.category_id = c.id
      LEFT JOIN users req ON br.requested_by = req.id
      LEFT JOIN users rev ON br.reviewed_by = rev.id
      WHERE br.id = ?
    `).get(id);
  },

  create: (data) => {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO budget_requests (
        department_id, category_id, requested_amount, reason, urgency,
        supporting_document, status, requested_by
      )
      VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?)
    `);

    const info = stmt.run(
      data.department_id,
      data.category_id,
      data.requested_amount,
      data.reason,
      data.urgency || 'MEDIUM',
      data.supporting_document || null,
      data.requested_by || null
    );
    return budgetRequestModel.getById(info.lastInsertRowid);
  },

  review: (id, { status, reviewed_by, review_comment }) => {
    const db = getDb();
    db.prepare(`
      UPDATE budget_requests
      SET status = ?, reviewed_by = ?, review_comment = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(status, reviewed_by || null, review_comment || null, id);
    return budgetRequestModel.getById(id);
  },

  delete: (id) => {
    const db = getDb();
    return db.prepare(`DELETE FROM budget_requests WHERE id = ?`).run(id);
  }
};

module.exports = budgetRequestModel;

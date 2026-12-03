/**
 * Alert Model
 */

const { getDb } = require('../config/db');

const alertModel = {
  getAll: (filters = {}) => {
    const db = getDb();
    let sql = `
      SELECT a.*,
             d.name as department_name, d.code as department_code,
             c.name as college_name
      FROM alerts a
      LEFT JOIN departments d ON a.department_id = d.id
      JOIN colleges c ON a.college_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.department_id) {
      sql += ` AND a.department_id = ?`;
      params.push(filters.department_id);
    }
    if (filters.college_id) {
      sql += ` AND a.college_id = ?`;
      params.push(filters.college_id);
    }
    if (filters.is_resolved !== undefined) {
      sql += ` AND a.is_resolved = ?`;
      params.push(filters.is_resolved ? 1 : 0);
    }
    if (filters.type) {
      sql += ` AND a.type = ?`;
      params.push(filters.type);
    }

    sql += ` ORDER BY a.is_resolved ASC, a.id DESC`;
    return db.prepare(sql).all(...params);
  },

  getById: (id) => {
    const db = getDb();
    return db.prepare(`
      SELECT a.*,
             d.name as department_name, d.code as department_code,
             c.name as college_name
      FROM alerts a
      LEFT JOIN departments d ON a.department_id = d.id
      JOIN colleges c ON a.college_id = c.id
      WHERE a.id = ?
    `).get(id);
  },

  create: (data) => {
    const db = getDb();
    const metricStr = typeof data.metric_data === 'object' ? JSON.stringify(data.metric_data) : data.metric_data;
    const stmt = db.prepare(`
      INSERT INTO alerts (
        college_id, department_id, type, severity, title, message, metric_data, is_resolved
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      data.college_id,
      data.department_id || null,
      data.type,
      data.severity || 'INFO',
      data.title,
      data.message,
      metricStr || null,
      data.is_resolved ? 1 : 0
    );
    return alertModel.getById(info.lastInsertRowid);
  },

  resolve: (id) => {
    const db = getDb();
    db.prepare(`UPDATE alerts SET is_resolved = 1 WHERE id = ?`).run(id);
    return alertModel.getById(id);
  },

  deleteByDeptAndType: (deptId, type) => {
    const db = getDb();
    return db.prepare(`DELETE FROM alerts WHERE department_id = ? AND type = ?`).run(deptId, type);
  }
};

module.exports = alertModel;

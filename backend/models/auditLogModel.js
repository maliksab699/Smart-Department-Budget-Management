/**
 * Audit Log Model
 */

const { getDb } = require('../config/db');

const auditLogModel = {
  create: (data) => {
    const db = getDb();
    const detailsStr = typeof data.details === 'object' ? JSON.stringify(data.details) : data.details;
    const stmt = db.prepare(`
      INSERT INTO audit_logs (
        user_id, workspace_role, college_id, department_id, action, module, record_id, ip_address, details
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      data.user_id || null,
      data.workspace_role || 'SYSTEM',
      data.college_id || null,
      data.department_id || null,
      data.action,
      data.module || 'SYSTEM',
      data.record_id ? String(data.record_id) : null,
      data.ip_address || null,
      detailsStr || null
    );
    return auditLogModel.getById(info.lastInsertRowid);
  },

  getById: (id) => {
    const db = getDb();
    return db.prepare(`
      SELECT al.*,
             u.full_name as user_name, u.username,
             d.name as department_name, d.code as department_code,
             c.name as college_name
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      LEFT JOIN departments d ON al.department_id = d.id
      LEFT JOIN colleges c ON al.college_id = c.id
      WHERE al.id = ?
    `).get(id);
  },

  getAll: (filters = {}) => {
    const db = getDb();
    let sql = `
      SELECT al.*,
             u.full_name as user_name, u.username,
             d.name as department_name, d.code as department_code,
             c.name as college_name
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      LEFT JOIN departments d ON al.department_id = d.id
      LEFT JOIN colleges c ON al.college_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.department_id) {
      sql += ` AND al.department_id = ?`;
      params.push(filters.department_id);
    }
    if (filters.college_id) {
      sql += ` AND al.college_id = ?`;
      params.push(filters.college_id);
    }
    if (filters.module) {
      sql += ` AND al.module = ?`;
      params.push(filters.module);
    }

    sql += ` ORDER BY al.id DESC`;

    const limit = filters.limit ? Number(filters.limit) : 50;
    sql += ` LIMIT ?`;
    params.push(limit);

    if (filters.offset) {
      sql += ` OFFSET ?`;
      params.push(Number(filters.offset));
    }

    return db.prepare(sql).all(...params);
  }
};

module.exports = auditLogModel;

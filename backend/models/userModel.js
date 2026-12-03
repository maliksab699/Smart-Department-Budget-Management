/**
 * User Model
 * Stores user profiles and login details in the database
 */

const { getDb } = require('../config/db');

const userModel = {
  getAll: (collegeId = null) => {
    const db = getDb();
    if (collegeId) {
      return db.prepare(`
        SELECT u.id, u.username, u.full_name, u.email, u.role, u.college_id, u.department_id,
               u.is_active, u.last_login_at, u.created_at,
               c.name as college_name, d.name as department_name, d.code as department_code
        FROM users u
        LEFT JOIN colleges c ON u.college_id = c.id
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE u.college_id = ?
        ORDER BY u.id ASC
      `).all(collegeId);
    }
    return db.prepare(`
      SELECT u.id, u.username, u.full_name, u.email, u.role, u.college_id, u.department_id,
             u.is_active, u.last_login_at, u.created_at,
             c.name as college_name, d.name as department_name, d.code as department_code
      FROM users u
      LEFT JOIN colleges c ON u.college_id = c.id
      LEFT JOIN departments d ON u.department_id = d.id
      ORDER BY u.id ASC
    `).all();
  },

  getById: (id) => {
    const db = getDb();
    return db.prepare(`
      SELECT u.id, u.username, u.full_name, u.email, u.role, u.college_id, u.department_id,
             u.is_active, u.last_login_at, u.created_at,
             c.name as college_name, d.name as department_name, d.code as department_code
      FROM users u
      LEFT JOIN colleges c ON u.college_id = c.id
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE u.id = ?
    `).get(id);
  },

  getByUsername: (username) => {
    const db = getDb();
    return db.prepare(`
      SELECT u.id, u.username, u.full_name, u.email, u.role, u.college_id, u.department_id,
             u.is_active, u.last_login_at, u.created_at,
             c.name as college_name, d.name as department_name, d.code as department_code
      FROM users u
      LEFT JOIN colleges c ON u.college_id = c.id
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE LOWER(u.username) = LOWER(?)
    `).get(username);
  },

  getByRoleAndDept: (role, deptId = null, collegeId = null) => {
    const db = getDb();
    if (role === 'DEPARTMENT_ADMIN' && deptId) {
      return db.prepare(`
        SELECT u.id, u.username, u.full_name, u.email, u.role, u.college_id, u.department_id,
               u.is_active, u.last_login_at, u.created_at,
               c.name as college_name, d.name as department_name, d.code as department_code
        FROM users u
        LEFT JOIN colleges c ON u.college_id = c.id
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE u.role = 'DEPARTMENT_ADMIN' AND u.department_id = ?
        LIMIT 1
      `).get(deptId);
    }

    if (role === 'COLLEGE_ADMIN' && collegeId) {
      return db.prepare(`
        SELECT u.id, u.username, u.full_name, u.email, u.role, u.college_id, u.department_id,
               u.is_active, u.last_login_at, u.created_at,
               c.name as college_name, d.name as department_name
        FROM users u
        LEFT JOIN colleges c ON u.college_id = c.id
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE u.role = 'COLLEGE_ADMIN' AND u.college_id = ?
        LIMIT 1
      `).get(collegeId);
    }

    return db.prepare(`
      SELECT u.id, u.username, u.full_name, u.email, u.role, u.college_id, u.department_id,
             u.is_active, u.last_login_at, u.created_at,
             c.name as college_name, d.name as department_name
      FROM users u
      LEFT JOIN colleges c ON u.college_id = c.id
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE u.role = ?
      LIMIT 1
    `).get(role);
  },

  updateLastLogin: (id) => {
    const db = getDb();
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    db.prepare(`UPDATE users SET last_login_at = ? WHERE id = ?`).run(now, id);
    return now;
  },

  create: (userData) => {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO users (username, full_name, email, role, college_id, department_id, is_active, last_login_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      userData.username,
      userData.full_name,
      userData.email || null,
      userData.role,
      userData.college_id || null,
      userData.department_id || null,
      userData.is_active !== undefined ? userData.is_active : 1,
      null
    );
    return userModel.getById(info.lastInsertRowid);
  },

  update: (id, userData) => {
    const db = getDb();
    const current = userModel.getById(id);
    if (!current) return null;

    db.prepare(`
      UPDATE users
      SET full_name = ?, email = ?, role = ?, college_id = ?, department_id = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      userData.full_name || current.full_name,
      userData.email !== undefined ? userData.email : current.email,
      userData.role || current.role,
      userData.college_id !== undefined ? userData.college_id : current.college_id,
      userData.department_id !== undefined ? userData.department_id : current.department_id,
      userData.is_active !== undefined ? userData.is_active : current.is_active,
      id
    );
    return userModel.getById(id);
  },

  delete: (id) => {
    const db = getDb();
    return db.prepare(`DELETE FROM users WHERE id = ?`).run(id);
  }
};

module.exports = userModel;

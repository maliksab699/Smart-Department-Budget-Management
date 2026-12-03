/**
 * Category Model
 */

const { getDb } = require('../config/db');

const categoryModel = {
  getAll: () => {
    const db = getDb();
    return db.prepare(`SELECT * FROM categories ORDER BY id ASC`).all();
  },

  getById: (id) => {
    const db = getDb();
    return db.prepare(`SELECT * FROM categories WHERE id = ?`).get(id);
  },

  getByName: (name) => {
    const db = getDb();
    return db.prepare(`SELECT * FROM categories WHERE LOWER(name) = LOWER(?)`).get(name);
  },

  create: (data) => {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO categories (name, description, is_default)
      VALUES (?, ?, ?)
    `);
    const info = stmt.run(data.name, data.description || null, data.is_default !== undefined ? data.is_default : 1);
    return categoryModel.getById(info.lastInsertRowid);
  }
};

module.exports = categoryModel;

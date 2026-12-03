/**
 * Database Initialization and Seed Runner
 * Smart College Department Budget Management System
 */

const fs = require('fs');
const path = require('path');
const { getDb } = require('../config/db');
const seedData = require('./seed/seedData');

function initDatabase(force = false) {
  const db = getDb();

  // Read schema SQL file
  const schemaPath = path.resolve(__dirname, 'schema/schema.sqlite.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  // If force is requested, drop existing tables
  if (force) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      DROP TABLE IF EXISTS audit_logs;
      DROP TABLE IF EXISTS alerts;
      DROP TABLE IF EXISTS budget_requests;
      DROP TABLE IF EXISTS expenses;
      DROP TABLE IF EXISTS budgets;
      DROP TABLE IF EXISTS users;
      DROP TABLE IF EXISTS categories;
      DROP TABLE IF EXISTS departments;
      DROP TABLE IF EXISTS colleges;
      PRAGMA foreign_keys = ON;
    `);
    console.log('[DB] Dropped all tables (force = true)');
  }

  // Execute schema creation
  db.exec(schemaSql);
  console.log('[DB] Database schema verified/created successfully.');

  const requestColumns = db.prepare('PRAGMA table_info(budget_requests)').all();
  if (!requestColumns.some((column) => column.name === 'urgency')) {
    db.exec(`
      ALTER TABLE budget_requests
      ADD COLUMN urgency TEXT NOT NULL DEFAULT 'MEDIUM'
      CHECK (urgency IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'))
    `);
    console.log('[DB] Added budget request urgency column.');
  }

  // Check if data already seeded
  const collegeCount = db.prepare('SELECT COUNT(*) as count FROM colleges').get().count;

  if (collegeCount === 0 || force) {
    console.log('[DB] Seeding realistic demo data...');

    const insertCollege = db.prepare(`
      INSERT INTO colleges (id, name, code, total_budget, currency, financial_year)
      VALUES (@id, @name, @code, @total_budget, @currency, @financial_year)
    `);

    const insertCategory = db.prepare(`
      INSERT INTO categories (id, name, description, is_default)
      VALUES (@id, @name, @description, @is_default)
    `);

    const insertDepartment = db.prepare(`
      INSERT INTO departments (id, college_id, name, code, description, allocated_budget)
      VALUES (@id, @college_id, @name, @code, @description, @allocated_budget)
    `);

    const insertUser = db.prepare(`
      INSERT INTO users (id, username, full_name, email, role, college_id, department_id, is_active, last_login_at)
      VALUES (@id, @username, @full_name, @email, @role, @college_id, @department_id, 1, @last_login_at)
    `);

    const insertBudget = db.prepare(`
      INSERT INTO budgets (id, department_id, category_id, financial_year, allocated_amount, planned_amount, start_date, end_date, description, status)
      VALUES (@id, @department_id, @category_id, @financial_year, @allocated_amount, @planned_amount, @start_date, @end_date, @description, @status)
    `);

    const insertExpense = db.prepare(`
      INSERT INTO expenses (id, department_id, category_id, budget_id, description, amount, date, vendor, payment_method, receipt_url, status, created_by)
      VALUES (@id, @department_id, @category_id, @budget_id, @description, @amount, @date, @vendor, @payment_method, @receipt_url, @status, @created_by)
    `);

    const insertRequest = db.prepare(`
      INSERT INTO budget_requests (id, department_id, category_id, requested_amount, reason, supporting_document, status, reviewed_by, review_comment, requested_by)
      VALUES (@id, @department_id, @category_id, @requested_amount, @reason, @supporting_document, @status, @reviewed_by, @review_comment, @requested_by)
    `);

    const insertAlert = db.prepare(`
      INSERT INTO alerts (id, college_id, department_id, type, severity, title, message, metric_data, is_resolved)
      VALUES (@id, @college_id, @department_id, @type, @severity, @title, @message, @metric_data, @is_resolved)
    `);

    const insertAudit = db.prepare(`
      INSERT INTO audit_logs (id, user_id, workspace_role, college_id, department_id, action, module, record_id, ip_address, details)
      VALUES (@id, @user_id, @workspace_role, @college_id, @department_id, @action, @module, @record_id, @ip_address, @details)
    `);

    // Run transaction
    const seedTransaction = db.transaction(() => {
      for (const col of seedData.colleges) insertCollege.run(col);
      for (const cat of seedData.categories) insertCategory.run({ ...cat, is_default: 1 });
      for (const dept of seedData.departments) insertDepartment.run(dept);
      for (const usr of seedData.users) insertUser.run(usr);
      for (const bgt of seedData.budgets) insertBudget.run(bgt);
      for (const exp of seedData.expenses) insertExpense.run(exp);
      for (const req of seedData.budgetRequests) insertRequest.run(req);
      for (const alt of seedData.alerts) insertAlert.run(alt);
      for (const aud of seedData.auditLogs) insertAudit.run(aud);
    });

    seedTransaction();
    console.log(`[DB] Seeding completed: ${seedData.colleges.length} College, ${seedData.departments.length} Departments, ${seedData.categories.length} Categories, ${seedData.users.length} Users, ${seedData.budgets.length} Budgets, ${seedData.expenses.length} Expenses, ${seedData.budgetRequests.length} Requests, ${seedData.alerts.length} Alerts, ${seedData.auditLogs.length} Audit Logs.`);
  } else {
    console.log(`[DB] Database already initialized with ${collegeCount} college(s).`);
  }

  return db;
}

if (require.main === module) {
  const force = process.argv.includes('--force');
  initDatabase(force);
  console.log('[DB] Initialization script finished.');
}

module.exports = {
  initDatabase
};

/**
 * Standalone Manual Excel Import Script
 * Imports demo data from Smart_Department_Budget_Demo_Data.xlsx into SQLite.
 *
 * Usage:
 *   node scripts/importExcel.js [path-to-xlsx] [--dry-run]
 *
 * Notes:
 *   - Does NOT run automatically on server startup.
 *   - Does NOT modify frontend or server.js.
 *   - Uses Node built-ins (fs, path, zlib) + existing backend db/schema/alertEngine.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { getDb } = require('../config/db');
const alertEngine = require('../services/alerts/alertEngine');

const DEFAULT_CATEGORIES = [
  { name: 'Infrastructure', description: 'Classrooms, furniture, building maintenance' },
  { name: 'Equipment', description: 'Hardware, instruments, machines, devices' },
  { name: 'Laboratory', description: 'Lab consumables, testing equipment, apparatus' },
  { name: 'Software', description: 'Software licenses, subscriptions, cloud credits' },
  { name: 'Events', description: 'Conferences, technical fests, workshops, seminars' },
  { name: 'Maintenance', description: 'Equipment servicing, repairs, AMC contracts' },
  { name: 'Training', description: 'Faculty development, staff skill enhancement' },
  { name: 'Research', description: 'Research grants, project development, publications' },
  { name: 'Travel', description: 'Academic conferences, study tours, official visits' },
  { name: 'Stationery', description: 'Office supplies, printing, paper, stationery' },
  { name: 'Utilities', description: 'Power, internet bandwidth, cloud utilities' },
  { name: 'Miscellaneous', description: 'Incidental and unforeseen departmental expenses' }
];

// ---------------------------------------------------------------------------
// Minimal Zero-Dependency XLSX (ZIP + OOXML) Parser
// ---------------------------------------------------------------------------

function extractZipEntries(filePath) {
  const buf = fs.readFileSync(filePath);

  // Locate End of Central Directory (PK\x05\x06)
  let eocdOffset = -1;
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid .xlsx file: ZIP End of Central Directory not found.');
  }

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  let cdPos = buf.readUInt32LE(eocdOffset + 16);
  const entries = new Map();

  for (let i = 0; i < totalEntries; i++) {
    if (buf.readUInt32LE(cdPos) !== 0x02014b50) {
      throw new Error('Invalid .xlsx file: Corrupt ZIP Central Directory.');
    }

    const compressionMethod = buf.readUInt16LE(cdPos + 10);
    const compressedSize = buf.readUInt32LE(cdPos + 20);
    const fileNameLen = buf.readUInt16LE(cdPos + 28);
    const extraLen = buf.readUInt16LE(cdPos + 30);
    const commentLen = buf.readUInt16LE(cdPos + 32);
    const localHeaderOffset = buf.readUInt32LE(cdPos + 42);
    const fileName = buf.toString('utf8', cdPos + 46, cdPos + 46 + fileNameLen);

    if (buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      throw new Error(`Invalid .xlsx file: Corrupt local header for ${fileName}.`);
    }

    const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compressedSlice = buf.subarray(dataStart, dataStart + compressedSize);

    let data;
    if (compressionMethod === 0) {
      data = compressedSlice;
    } else if (compressionMethod === 8) {
      data = zlib.inflateRawSync(compressedSlice);
    } else {
      throw new Error(`Unsupported ZIP compression method ${compressionMethod} for ${fileName}.`);
    }

    entries.set(fileName, data);
    cdPos += 46 + fileNameLen + extraLen + commentLen;
  }

  return entries;
}

function decodeXmlEntities(text) {
  return String(text)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&amp;/g, '&');
}

function parseAttributes(attrString) {
  const attrs = {};
  const attrRegex = /([^\s=]+)="([^"]*)"/g;
  let match;
  while ((match = attrRegex.exec(attrString)) !== null) {
    attrs[match[1]] = decodeXmlEntities(match[2]);
  }
  return attrs;
}

function parseSharedStrings(xmlText) {
  if (!xmlText) return [];
  const strings = [];
  const siRegex = /<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g;
  let siMatch;
  while ((siMatch = siRegex.exec(xmlText)) !== null) {
    const inner = siMatch[1];
    const parts = [];
    const tRegex = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
    let tMatch;
    while ((tMatch = tRegex.exec(inner)) !== null) {
      parts.push(decodeXmlEntities(tMatch[1]));
    }
    strings.push(parts.join(''));
  }
  return strings;
}

function colRefToIndex(cellRef) {
  const letters = String(cellRef || '').replace(/\d+/g, '').toUpperCase();
  let index = 0;
  for (let i = 0; i < letters.length; i++) {
    index = index * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, index - 1);
}

function parseWorksheetTable(xmlText, sharedStrings) {
  const rawRows = [];
  const rowRegex = /<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/g;
  let rowMatch;

  while ((rowMatch = rowRegex.exec(xmlText)) !== null) {
    const rowContent = rowMatch[1];
    const cells = [];
    const cellRegex = /<c\s+([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cellMatch;

    while ((cellMatch = cellRegex.exec(rowContent)) !== null) {
      const attrs = parseAttributes(cellMatch[1]);
      const body = cellMatch[2] || '';
      const colIdx = attrs.r ? colRefToIndex(attrs.r) : cells.length;
      const cellType = attrs.t || '';

      let value = null;
      if (cellType === 'inlineStr') {
        const parts = [];
        const tRegex = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
        let tMatch;
        while ((tMatch = tRegex.exec(body)) !== null) {
          parts.push(decodeXmlEntities(tMatch[1]));
        }
        value = parts.join('');
      } else {
        const vMatch = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(body);
        if (vMatch) {
          const rawVal = decodeXmlEntities(vMatch[1]);
          if (cellType === 's') {
            value = sharedStrings[Number(rawVal)] ?? '';
          } else if (cellType === 'b') {
            value = rawVal === '1';
          } else {
            value = rawVal;
          }
        }
      }

      cells[colIdx] = value;
    }

    if (cells.some((val) => val !== undefined && val !== null && String(val).trim() !== '')) {
      rawRows.push(cells);
    }
  }

  if (rawRows.length === 0) return [];

  const headers = rawRows[0].map((h) => String(h || '').trim());
  return rawRows.slice(1).map((row) => {
    const record = {};
    headers.forEach((header, idx) => {
      if (header) {
        const val = row[idx];
        record[header] = val === undefined ? null : val;
      }
    });
    return record;
  });
}

function readWorkbookSheets(xlsxPath) {
  const entries = extractZipEntries(xlsxPath);

  const workbookXml = entries.get('xl/workbook.xml')?.toString('utf8');
  const relsXml = entries.get('xl/_rels/workbook.xml.rels')?.toString('utf8');
  if (!workbookXml || !relsXml) {
    throw new Error('Invalid .xlsx file: Missing workbook metadata.');
  }

  const sharedStringsXml = entries.get('xl/sharedStrings.xml')?.toString('utf8');
  const sharedStrings = parseSharedStrings(sharedStringsXml);

  const relMap = new Map();
  const relRegex = /<Relationship\s+([^>]*?)\/?>/g;
  let relMatch;
  while ((relMatch = relRegex.exec(relsXml)) !== null) {
    const attrs = parseAttributes(relMatch[1]);
    if (attrs.Id && attrs.Target) {
      const normalized = attrs.Target.replace(/^\/+/, '');
      relMap.set(attrs.Id, normalized.startsWith('xl/') ? normalized : `xl/${normalized}`);
    }
  }

  const sheets = {};
  const sheetRegex = /<sheet\s+([^>]*?)\/?>/g;
  let sheetMatch;
  while ((sheetMatch = sheetRegex.exec(workbookXml)) !== null) {
    const attrs = parseAttributes(sheetMatch[1]);
    const sheetName = attrs.name;
    const relId = attrs['r:id'];
    const targetPath = relMap.get(relId);
    if (sheetName && targetPath && entries.has(targetPath)) {
      const sheetXml = entries.get(targetPath).toString('utf8');
      sheets[sheetName] = parseWorksheetTable(sheetXml, sharedStrings);
    }
  }

  return sheets;
}

// ---------------------------------------------------------------------------
// Data Mapping & Import Logic
// ---------------------------------------------------------------------------

function resolveWorkbookPath(explicitPath) {
  if (explicitPath) {
    const resolved = path.resolve(explicitPath);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Workbook not found at: ${resolved}`);
    }
    return resolved;
  }

  const candidates = [
    path.resolve(__dirname, '../../Smart_Department_Budget_Demo_Data.xlsx'),
    path.resolve(__dirname, '../../../Smart_Department_Budget_Demo_Data.xlsx'),
    path.resolve(__dirname, '../../../../Smart_Department_Budget_Demo_Data.xlsx')
  ];

  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error(
      `Could not locate Smart_Department_Budget_Demo_Data.xlsx. Searched:\n  - ${candidates.join('\n  - ')}`
    );
  }
  return found;
}

function deriveDepartmentCode(deptRow) {
  const username = String(deptRow.demo_username || '').trim();
  if (username.includes('-')) {
    return username.split('-')[0].trim().toUpperCase();
  }
  return String(deptRow.department_id).trim().toUpperCase();
}

function normalizeExpenseStatus(rawStatus) {
  const upper = String(rawStatus || '').trim().toUpperCase();
  if (['PENDING', 'APPROVED', 'REJECTED', 'PAID'].includes(upper)) {
    return upper;
  }
  // Workbook uses "Recorded"; backend totals count status = 'APPROVED'
  return 'APPROVED';
}

function normalizeRequestStatus(rawStatus) {
  const upper = String(rawStatus || '').trim().toUpperCase();
  if (['PENDING', 'APPROVED', 'REJECTED'].includes(upper)) {
    return upper;
  }
  throw new Error(`Unsupported budget request status in workbook: "${rawStatus}"`);
}

function buildImportPlan(sheets) {
  const requiredSheets = ['Departments', 'Allocations', 'Expenses', 'Budget Requests'];
  for (const name of requiredSheets) {
    if (!Array.isArray(sheets[name])) {
      throw new Error(`Workbook is missing required sheet: "${name}"`);
    }
  }

  const deptRows = sheets['Departments'];
  const allocRows = sheets['Allocations'];
  const expenseRows = sheets['Expenses'];
  const requestRows = sheets['Budget Requests'];

  const allocationByDeptCode = new Map();
  const allocationRefByDeptCode = new Map();
  for (const alloc of allocRows) {
    const key = String(alloc.department_id || '').trim();
    const amount = Number(alloc.allocated_amount_inr) || 0;
    allocationByDeptCode.set(key, (allocationByDeptCode.get(key) || 0) + amount);
    if (alloc.source_reference) {
      allocationRefByDeptCode.set(key, String(alloc.source_reference).trim());
    }
  }

  const totalAllocated = Array.from(allocationByDeptCode.values()).reduce((sum, val) => sum + val, 0);
  const fiscalYear = String(allocRows[0]?.fiscal_year || expenseRows[0]?.fiscal_year || '2026-27').trim();

  const college = {
    id: 1,
    name: 'Smart College (Demo)',
    code: 'DEMO',
    total_budget: totalAllocated,
    currency: 'INR',
    financial_year: fiscalYear
  };

  // Build categories (12 defaults + any extra present in workbook)
  const categories = DEFAULT_CATEGORIES.map((cat, idx) => ({
    id: idx + 1,
    name: cat.name,
    description: cat.description,
    is_default: 1
  }));
  const categoryIdByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));

  const ensureCategoryId = (categoryName) => {
    const clean = String(categoryName || '').trim();
    const key = clean.toLowerCase();
    if (categoryIdByName.has(key)) {
      return categoryIdByName.get(key);
    }
    const nextId = categories.length + 1;
    categories.push({
      id: nextId,
      name: clean,
      description: 'Imported from Excel workbook',
      is_default: 0
    });
    categoryIdByName.set(key, nextId);
    return nextId;
  };

  // Build departments + users
  const deptIdByWorkbookId = new Map();
  const hodUserIdByWorkbookDeptId = new Map();

  const departments = deptRows.map((row, idx) => {
    const numericId = idx + 1;
    const workbookDeptId = String(row.department_id).trim();
    const allocated = allocationByDeptCode.get(workbookDeptId) || 0;
    const sourceRef = allocationRefByDeptCode.get(workbookDeptId);

    deptIdByWorkbookId.set(workbookDeptId, numericId);

    return {
      id: numericId,
      college_id: college.id,
      name: String(row.department_name).trim(),
      code: deriveDepartmentCode(row),
      description: `Demo department ${workbookDeptId}${sourceRef ? ` (${sourceRef})` : ''}`,
      allocated_budget: allocated
    };
  });

  const collegeAdminUser = {
    id: 1,
    username: 'college_admin',
    full_name: 'College Administrator (Demo)',
    email: 'college.admin@example.edu',
    role: 'COLLEGE_ADMIN',
    college_id: college.id,
    department_id: null,
    is_active: 1,
    last_login_at: null
  };

  const users = [
    collegeAdminUser,
    ...deptRows.map((row, idx) => {
      const userId = idx + 2;
      const workbookDeptId = String(row.department_id).trim();
      const deptId = deptIdByWorkbookId.get(workbookDeptId);
      hodUserIdByWorkbookDeptId.set(workbookDeptId, userId);

      return {
        id: userId,
        username: String(row.demo_username).trim(),
        full_name: `${String(row.department_name).trim()} HOD (${String(row.demo_username).trim()})`,
        email: String(row.demo_email || '').trim() || null,
        role: 'DEPARTMENT_ADMIN',
        college_id: college.id,
        department_id: deptId,
        is_active: 1,
        last_login_at: null
      };
    })
  ];

  // Build expenses
  const expenses = expenseRows.map((row, idx) => {
    const workbookDeptId = String(row.department_id).trim();
    const deptId = deptIdByWorkbookId.get(workbookDeptId);
    if (!deptId) {
      throw new Error(`Expense ${row.expense_id} references unknown department_id "${workbookDeptId}".`);
    }

    return {
      id: idx + 1,
      department_id: deptId,
      category_id: ensureCategoryId(row.category),
      budget_id: null,
      description: String(row.description).trim(),
      amount: Number(row.amount_inr),
      date: String(row.expense_date).trim(),
      vendor: null,
      payment_method: 'Bank Transfer',
      receipt_url: row.bill_reference ? String(row.bill_reference).trim() : null,
      status: normalizeExpenseStatus(row.record_status),
      created_by: hodUserIdByWorkbookDeptId.get(workbookDeptId) || collegeAdminUser.id
    };
  });

  // Build budget requests
  const budgetRequests = requestRows.map((row, idx) => {
    const workbookDeptId = String(row.department_id).trim();
    const deptId = deptIdByWorkbookId.get(workbookDeptId);
    if (!deptId) {
      throw new Error(`Budget Request ${row.request_id} references unknown department_id "${workbookDeptId}".`);
    }

    const reviewerText = row.reviewed_by ? String(row.reviewed_by).trim() : '';

    return {
      id: idx + 1,
      department_id: deptId,
      category_id: ensureCategoryId(row.category),
      requested_amount: Number(row.requested_amount_inr),
      reason: String(row.justification).trim(),
      urgency: 'MEDIUM',
      supporting_document: row.request_id ? String(row.request_id).trim() : null,
      status: normalizeRequestStatus(row.status),
      reviewed_by: reviewerText ? collegeAdminUser.id : null,
      review_comment: reviewerText ? `Reviewed by ${reviewerText}` : null,
      requested_by: hodUserIdByWorkbookDeptId.get(workbookDeptId) || collegeAdminUser.id,
      created_at: row.request_date ? `${String(row.request_date).trim()} 00:00:00` : null
    };
  });

  return {
    college,
    categories,
    departments,
    users,
    expenses,
    budgetRequests
  };
}

function executeImport(plan, workbookPath) {
  const db = getDb();
  const schemaPath = path.resolve(__dirname, '../database/schema/schema.sqlite.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);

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
    VALUES (@id, @username, @full_name, @email, @role, @college_id, @department_id, @is_active, @last_login_at)
  `);

  const insertExpense = db.prepare(`
    INSERT INTO expenses (id, department_id, category_id, budget_id, description, amount, date, vendor, payment_method, receipt_url, status, created_by)
    VALUES (@id, @department_id, @category_id, @budget_id, @description, @amount, @date, @vendor, @payment_method, @receipt_url, @status, @created_by)
  `);

  const insertRequest = db.prepare(`
    INSERT INTO budget_requests (id, department_id, category_id, requested_amount, reason, urgency, supporting_document, status, reviewed_by, review_comment, requested_by, created_at, updated_at)
    VALUES (@id, @department_id, @category_id, @requested_amount, @reason, @urgency, @supporting_document, @status, @reviewed_by, @review_comment, @requested_by, COALESCE(@created_at, CURRENT_TIMESTAMP), COALESCE(@created_at, CURRENT_TIMESTAMP))
  `);

  const insertAudit = db.prepare(`
    INSERT INTO audit_logs (user_id, workspace_role, college_id, department_id, action, module, record_id, ip_address, details)
    VALUES (@user_id, @workspace_role, @college_id, @department_id, @action, @module, @record_id, @ip_address, @details)
  `);

  const importTx = db.transaction(() => {
    db.exec(`
      DELETE FROM audit_logs;
      DELETE FROM alerts;
      DELETE FROM budget_requests;
      DELETE FROM expenses;
      DELETE FROM budgets;
      DELETE FROM users;
      DELETE FROM departments;
      DELETE FROM colleges;
      DELETE FROM categories;
      DELETE FROM sqlite_sequence WHERE name IN (
        'audit_logs', 'alerts', 'budget_requests', 'expenses',
        'budgets', 'users', 'departments', 'colleges', 'categories'
      );
    `);

    insertCollege.run(plan.college);
    for (const cat of plan.categories) insertCategory.run(cat);
    for (const dept of plan.departments) insertDepartment.run(dept);
    for (const usr of plan.users) insertUser.run(usr);
    for (const exp of plan.expenses) insertExpense.run(exp);
    for (const req of plan.budgetRequests) insertRequest.run(req);

    insertAudit.run({
      user_id: 1,
      workspace_role: 'COLLEGE_ADMIN',
      college_id: plan.college.id,
      department_id: null,
      action: `Imported demo data from ${path.basename(workbookPath)}`,
      module: 'SYSTEM',
      record_id: null,
      ip_address: 'LOCAL_SCRIPT',
      details: JSON.stringify({
        workbook: path.basename(workbookPath),
        departments: plan.departments.length,
        users: plan.users.length,
        expenses: plan.expenses.length,
        budget_requests: plan.budgetRequests.length
      })
    });
  });

  importTx();
  alertEngine.evaluateAll(plan.college.id);
}

function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const explicitPath = args.find((arg) => !arg.startsWith('--'));

  const workbookPath = resolveWorkbookPath(explicitPath);
  const sheets = readWorkbookSheets(workbookPath);
  const plan = buildImportPlan(sheets);

  console.log(`[Excel Import] Workbook: ${workbookPath}`);
  console.log(
    `[Excel Import] Planned inserts -> colleges: 1, categories: ${plan.categories.length}, departments: ${plan.departments.length}, users: ${plan.users.length}, expenses: ${plan.expenses.length}, budget_requests: ${plan.budgetRequests.length}`
  );

  if (dryRun) {
    console.log('\n[Dry Run] No database changes were made.');
    console.log(JSON.stringify(plan, null, 2));
    return;
  }

  executeImport(plan, workbookPath);
  console.log('[Excel Import] Import completed successfully.');
}

if (require.main === module) {
  try {
    main();
  } catch (err) {
    console.error('[Excel Import ERROR]', err.message);
    process.exit(1);
  }
}

module.exports = {
  readWorkbookSheets,
  buildImportPlan,
  executeImport
};

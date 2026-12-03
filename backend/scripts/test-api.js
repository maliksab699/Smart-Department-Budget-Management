/**
 * Comprehensive API & RBAC Verification Test Suite
 * Tests all endpoints, strict department privacy isolation,
 * budget calculations, overspending alerts, and audit logs.
 */

const http = require('http');
const app = require('../app');
const { initDatabase } = require('../database/initDb');

let server;
const PORT = 5566;
const BASE_URL = `http://localhost:${PORT}/api/v1`;

let passedCount = 0;
let failedCount = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`  ✅ PASS: ${testName}`);
    passedCount++;
  } else {
    console.error(`  ❌ FAIL: ${testName}`);
    failedCount++;
  }
}

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const response = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  return { status: response.status, data };
}

async function runTests() {
  console.log('\n============================================================');
  console.log('🧪 RUNNING SMART COLLEGE BUDGET MANAGEMENT API TEST SUITE');
  console.log('============================================================\n');

  // 1. Health Check
  console.log('--- 1. Service Health & Routing ---');
  const healthRes = await request('/health');
  assert(healthRes.status === 200 && healthRes.data.status === 'HEALTHY', 'GET /api/v1/health returns 200 HEALTHY');

  // 2. Auth & Workspace Selector (Saved in DB)
  console.log('\n--- 2. Workspace Selector & Database Login Details ---');
  const workspacesRes = await request('/auth/workspaces');
  assert(workspacesRes.status === 200 && workspacesRes.data.data.length >= 6, 'GET /auth/workspaces returns all available roles and departments');

  const selectRes = await request('/auth/select-workspace', {
    method: 'POST',
    body: { role: 'DEPARTMENT_ADMIN', department_id: 1 } // CSE
  });
  assert(
    selectRes.status === 200 && selectRes.data.data.user.last_login_at !== null,
    'POST /auth/select-workspace updates last_login_at in database users table'
  );

  const loginRes = await request('/auth/login', {
    method: 'POST',
    body: { username: 'cse_admin' }
  });
  assert(
    loginRes.status === 200 && loginRes.data.data.user.role === 'DEPARTMENT_ADMIN',
    'POST /auth/login verifies credentials and retrieves user from database'
  );

  // 3. Strict Department Privacy & Isolation Checks
  console.log('\n--- 3. Strict Multi-Tenant Department Privacy & Isolation ---');

  // CSE Headers:
  const cseHeaders = {
    'x-workspace-role': 'DEPARTMENT_ADMIN',
    'x-department-id': '1',
    'x-user-id': '2'
  };

  // Test 3a: CSE getting departments list must only receive CSE
  const cseDeptList = await request('/departments', { headers: cseHeaders });
  assert(
    cseDeptList.status === 200 && cseDeptList.data.data.length === 1 && cseDeptList.data.data[0].code === 'CSE',
    'CSE Department Admin listing /departments returns ONLY CSE data'
  );

  // Test 3b: CSE attempting to access ECE department by ID (ID: 2) -> MUST BE 403 Forbidden
  const cseAccessEce = await request('/departments/2', { headers: cseHeaders });
  assert(
    cseAccessEce.status === 403,
    'CSE Department Admin accessing ECE (/departments/2) triggers 403 Forbidden (Privacy Enforced)'
  );

  // Test 3c: CSE attempting to access College-Wide Analytics -> MUST BE 403 Forbidden
  const cseAccessCollegeAnalytics = await request('/analytics/college/1', { headers: cseHeaders });
  assert(
    cseAccessCollegeAnalytics.status === 403,
    'CSE Department Admin accessing College Analytics triggers 403 Forbidden'
  );

  // Test 3d: CSE accessing ECE department analytics -> MUST BE 403 Forbidden
  const cseAccessEceAnalytics = await request('/analytics/department/2', { headers: cseHeaders });
  assert(
    cseAccessEceAnalytics.status === 403,
    'CSE Department Admin accessing ECE Analytics (/analytics/department/2) triggers 403 Forbidden'
  );

  // Test 3e: CSE accessing own analytics -> 200 OK
  const cseOwnAnalytics = await request('/analytics/department/1', { headers: cseHeaders });
  assert(
    cseOwnAnalytics.status === 200 && cseOwnAnalytics.data.data.kpis.allocated_budget > 0,
    'CSE Department Admin accessing own analytics (/analytics/department/1) returns 200 OK'
  );

  // Test 3f: CSE attempting to view ECE expense -> MUST BE 403 Forbidden
  const cseAccessEceExpense = await request('/expenses/6', { headers: cseHeaders }); // expense #6 belongs to ECE
  assert(
    cseAccessEceExpense.status === 403,
    'CSE Department Admin viewing ECE expense (#6) triggers 403 Forbidden'
  );

  // 4. College Admin Access
  console.log('\n--- 4. College Admin Visibility & Analytics ---');
  const collegeAdminHeaders = {
    'x-workspace-role': 'COLLEGE_ADMIN',
    'x-college-id': '1',
    'x-user-id': '1'
  };

  const adminColleges = await request('/colleges/1/summary', { headers: collegeAdminHeaders });
  assert(
    adminColleges.status === 200 && adminColleges.data.data.total_college_budget === 20000000,
    'College Admin accesses college financial summary (₹2 Crores budget)'
  );

  const adminDeptList = await request('/departments', { headers: collegeAdminHeaders });
  assert(
    adminDeptList.status === 200 && adminDeptList.data.data.length === 5,
    'College Admin listing /departments sees all 5 departments in college'
  );

  const adminCollegeAnalytics = await request('/analytics/college/1', { headers: collegeAdminHeaders });
  assert(
    adminCollegeAnalytics.status === 200 &&
      adminCollegeAnalytics.data.data.kpis.overspent_departments >= 1 &&
      adminCollegeAnalytics.data.data.charts.department_utilisation.length === 5,
    'College Admin retrieves complete college analytics with 5 department utilisation metrics'
  );

  // 5. Expense Recording & Automatic Recalculation
  console.log('\n--- 5. Expense Recording & Automatic Budget Calculations ---');
  const newExpenseRes = await request('/expenses', {
    method: 'POST',
    headers: cseHeaders,
    body: {
      category_id: 2, // Equipment
      description: 'Arduino Mega & Sensor Kits for Robotics Project',
      amount: 50000.0,
      vendor: 'RoboCraze Bengaluru',
      payment_method: 'Corporate Card'
    }
  });

  assert(
    newExpenseRes.status === 201 &&
      newExpenseRes.data.data.department_metrics.actual_expenditure > 0 &&
      newExpenseRes.data.data.department_metrics.remaining_budget > 0,
    'Adding expense automatically recalculates department actual expenditure & remaining budget'
  );

  // 6. Overspending Alert Evaluation
  console.log('\n--- 6. Overspending & Warning Alert System ---');
  const alertsRes = await request('/alerts', { headers: collegeAdminHeaders });
  const civilOverspentAlert = alertsRes.data.data.find(
    (a) => a.department_code === 'Civil' && a.type === 'OVERSPENT'
  );
  assert(
    civilOverspentAlert !== undefined && civilOverspentAlert.severity === 'CRITICAL',
    'Civil Engineering (>100% utilisation) automatically triggers 🔴 OVERSPENT CRITICAL alert'
  );

  const eceWarningAlert = alertsRes.data.data.find(
    (a) => a.department_code === 'ECE' && a.type === 'WARNING'
  );
  assert(
    eceWarningAlert !== undefined && eceWarningAlert.severity === 'HIGH',
    'ECE (94% utilisation) automatically triggers 🟠 WARNING HIGH alert'
  );

  // 7. Budget Request Workflow (Submit -> Review -> Approve & Reallocate)
  console.log('\n--- 7. Budget Request Workflow & Automatic Reallocation ---');
  // CSE submits request for ₹3,00,000
  const submitReqRes = await request('/budget-requests', {
    method: 'POST',
    headers: cseHeaders,
    body: {
      category_id: 4, // Software
      requested_amount: 300000.0,
      reason: 'Additional GitHub Enterprise and JetBrains team licenses'
    }
  });

  assert(
    submitReqRes.status === 201 && submitReqRes.data.data.status === 'PENDING',
    'Department submits additional budget request with status PENDING'
  );

  const reqId = submitReqRes.data.data.id;

  // College Admin approves request
  const cseDeptBefore = await request('/departments/1', { headers: collegeAdminHeaders });
  const initialAllocated = cseDeptBefore.data.data.allocated_budget;

  const approveReqRes = await request(`/budget-requests/${reqId}/review`, {
    method: 'PUT',
    headers: collegeAdminHeaders,
    body: {
      status: 'APPROVED',
      review_comment: 'Approved by College Principal for semester research boost.'
    }
  });

  const cseDeptAfter = await request('/departments/1', { headers: collegeAdminHeaders });
  const updatedAllocated = cseDeptAfter.data.data.allocated_budget;

  assert(
    approveReqRes.status === 200 && updatedAllocated === initialAllocated + 300000,
    `Approving budget request automatically reallocates +₹3,00,000 to department budget (From ${initialAllocated} to ${updatedAllocated})`
  );

  // 8. Input Validation Checks
  console.log('\n--- 8. Data Validation & Error Handling ---');
  const invalidAmountRes = await request('/expenses', {
    method: 'POST',
    headers: cseHeaders,
    body: {
      category_id: 2,
      description: 'Invalid negative test',
      amount: -500 // Negative amount
    }
  });

  assert(
    invalidAmountRes.status === 400,
    'Negative expense amount rejected with 400 Bad Request validation error'
  );

  const missingFieldsRes = await request('/expenses', {
    method: 'POST',
    headers: cseHeaders,
    body: {
      category_id: 2
      // missing description and amount
    }
  });

  assert(
    missingFieldsRes.status === 400,
    'Missing required fields rejected with 400 Bad Request validation error'
  );

  // 9. Cost Optimisation Recommendations
  console.log('\n--- 9. Cost Optimisation Intelligence Engine ---');
  const recsRes = await request('/analytics/recommendations', { headers: collegeAdminHeaders });
  assert(
    recsRes.status === 200 && recsRes.data.data.length > 0,
    'Cost optimisation recommendations generated from real expenditure data'
  );

  // 10. Audit Logging Verification
  console.log('\n--- 10. Audit Logging Activity Trail ---');
  const auditRes = await request('/audit-logs', { headers: collegeAdminHeaders });
  assert(
    auditRes.status === 200 && auditRes.data.data.length >= 10,
    'Audit logs track all mutation activities (budget allocations, expenses, approvals, logins)'
  );

  console.log('\n============================================================');
  console.log(`TEST SUMMARY: ${passedCount} PASSED, ${failedCount} FAILED`);
  console.log('============================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

// Start server on port 5566 and run tests
server = app.listen(PORT, async () => {
  try {
    initDatabase(true); // reset and seed fresh
    await runTests();
  } catch (err) {
    console.error('Test execution error:', err);
    process.exit(1);
  } finally {
    server.close(() => {
      console.log('Test server shut down.');
      process.exit(failedCount > 0 ? 1 : 0);
    });
  }
});

import { apiRequest } from './apiClient';

const CATEGORY_ALIASES = {
  'lab equipment': 'Equipment',
  'research & grants': 'Research',
  'seminars & workshops': 'Events',
  'software licenses': 'Software',
  'maintenance & repairs': 'Maintenance',
  'faculty development': 'Training',
  'student hackathons': 'Events',
  'office supplies': 'Stationery',
};

let categoriesPromise;

const numericId = (id, label) => {
  const value = Number(id);
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${label} must be a valid numeric database ID.`);
  }
  return value;
};

const getCategories = () => {
  if (!categoriesPromise) {
    categoriesPromise = apiRequest('/categories').catch((error) => {
      categoriesPromise = null;
      throw error;
    });
  }
  return categoriesPromise;
};

async function categoryIdFor(name, suppliedId) {
  if (suppliedId) return numericId(suppliedId, 'Category ID');
  const categories = await getCategories();
  const normalizedName = String(name || '').trim().toLowerCase();
  const targetName = CATEGORY_ALIASES[normalizedName] || name;
  const category = categories.find(
    (item) => item.name.toLowerCase() === String(targetName || '').toLowerCase()
  );
  if (!category) {
    throw new Error(`The backend has no category matching "${name}".`);
  }
  return category.id;
}

const mapDepartment = (department, metrics = {}, analytics = null, hod = null) => {
  const statusLevel = metrics.status_level || department.status_level || 'HEALTHY';
  const categoryBreakdown = analytics?.charts?.category_spending?.map((item) => ({
    category: item.category_name,
    amount: Number(item.total_spent) || 0,
  })) || [];

  return {
    ...department,
    id: Number(department.id),
    name: department.name || metrics.department_name,
    code: department.code || metrics.department_code,
    allocatedBudget: Number(metrics.allocated_budget ?? department.allocated_budget) || 0,
    spentAmount: Number(metrics.actual_expenditure ?? department.total_spent) || 0,
    remainingBudget: Number(metrics.remaining_budget) || 0,
    utilizationPercentage: Number(metrics.utilisation_percentage) || 0,
    pendingRequestsCount: Number(metrics.pending_requests_count) || 0,
    statusLevel,
    overspent_amount: Number(metrics.overspent_amount) || 0,
    status: statusLevel === 'OVERSPENT'
      ? 'OVERSPENT'
      : statusLevel === 'WARNING' || statusLevel === 'ATTENTION'
        ? 'WARNING'
        : 'HEALTHY',
    committedAmount: 0,
    hodName: hod?.user?.full_name || '',
    hodEmail: hod?.user?.email || '',
    categoryBreakdown,
  };
};

const mapExpense = (expense) => ({
  ...expense,
  id: Number(expense.id),
  deptId: Number(expense.department_id),
  deptCode: expense.department_code,
  title: expense.description,
  category: expense.category_name,
  vendor: expense.vendor || '',
  paymentMethod: expense.payment_method,
  receiptUrl: expense.receipt_url,
  submittedBy: expense.created_by_name,
  notes: '',
});

const parseRequestReason = (reason = '') => {
  const separator = '\n\n';
  const separatorIndex = reason.indexOf(separator);
  if (separatorIndex < 0) {
    return { title: '', justification: reason };
  }
  return {
    title: reason.slice(0, separatorIndex),
    justification: reason.slice(separatorIndex + separator.length),
  };
};

const mapBudgetRequest = (request) => {
  const { title, justification } = parseRequestReason(request.reason);
  return {
    ...request,
    id: Number(request.id),
    deptId: Number(request.department_id),
    deptCode: request.department_code,
    deptName: request.department_name,
    category: request.category_name,
    title: title || `${request.category_name} budget request`,
    justification,
    amountRequested: Number(request.requested_amount),
    requestedBy: request.requested_by_name,
    approvedBy: request.status === 'APPROVED' ? request.reviewed_by_name : null,
    createdAt: request.created_at,
    urgency: request.urgency,
  };
};

export const budgetService = {
  async getCollegeSummary() {
    const analytics = await apiRequest('/analytics/college');
    const kpis = analytics.kpis;
    const departments = analytics.charts.department_utilisation || [];

    return {
      totalAllocated: Number(kpis.allocated_department_budget) || 0,
      totalSpent: Number(kpis.total_expenditure) || 0,
      remainingBudget: Number(kpis.remaining_budget) || 0,
      utilizationPercentage: Number(kpis.overall_utilisation_percentage) || 0,
      overspentCount: Number(kpis.overspent_departments) || 0,
      warningCount: departments.filter(
        (department) => department.status === 'WARNING'
      ).length,
      pendingRequestsCount: Number(kpis.pending_budget_requests) || 0,
      departmentCount: Number(kpis.total_departments) || 0,
      categoryBreakdown: (analytics.charts.category_expenditure || []).map((item) => ({
        category: item.category_name,
        amount: Number(item.total_spent) || 0,
      })),
    };
  },

  async getDepartments() {
    const departments = await apiRequest('/departments');
    const [workspaces, ...summaries] = await Promise.all([
      apiRequest('/auth/workspaces', { includeWorkspace: false }),
      ...departments.map((department) =>
        apiRequest(`/departments/${numericId(department.id, 'Department ID')}/summary`)
      ),
    ]);

    return departments.map((department, index) => {
      const workspace = workspaces.find(
        (item) => Number(item.department_id) === Number(department.id)
      );
      return mapDepartment(department, summaries[index], null, workspace);
    });
  },

  async getDepartmentById(deptId) {
    const id = numericId(deptId, 'Department ID');
    const [department, metrics, analytics, workspaces] = await Promise.all([
      apiRequest(`/departments/${id}`),
      apiRequest(`/departments/${id}/summary`),
      apiRequest(`/analytics/department/${id}`),
      apiRequest('/auth/workspaces', { includeWorkspace: false }),
    ]);
    const workspace = workspaces.find(
      (item) => Number(item.department_id) === id
    );
    return mapDepartment(department, metrics, analytics, workspace);
  },

  async getExpenses(filters = {}) {
    const params = new URLSearchParams();
    if (filters.deptId || filters.department_id) {
      params.set('department_id', numericId(filters.deptId || filters.department_id, 'Department ID'));
    }
    if (filters.search) params.set('search', filters.search);
    if (filters.categoryId) {
      params.set('category_id', numericId(filters.categoryId, 'Category ID'));
    }
    const query = params.toString();
    const expenses = await apiRequest(`/expenses${query ? `?${query}` : ''}`);
    return expenses.map(mapExpense);
  },

  async addExpense(expensePayload) {
    const departmentId = numericId(expensePayload.department_id || expensePayload.deptId, 'Department ID');
    const categoryId = await categoryIdFor(expensePayload.category, expensePayload.category_id);
    const result = await apiRequest('/expenses', {
      method: 'POST',
      body: JSON.stringify({
        department_id: departmentId,
        category_id: categoryId,
        description: expensePayload.title || expensePayload.description,
        amount: Number(expensePayload.amount),
        date: expensePayload.date || new Date().toISOString().slice(0, 10),
        vendor: expensePayload.vendor,
        payment_method: expensePayload.paymentMethod || expensePayload.payment_method,
        receipt_url: expensePayload.receiptUrl || expensePayload.receipt_url,
      }),
    });
    return mapExpense(result.expense);
  },

  async getBudgetRequests(deptId = null) {
    const params = new URLSearchParams();
    if (deptId) params.set('department_id', numericId(deptId, 'Department ID'));
    const query = params.toString();
    const requests = await apiRequest(`/budget-requests${query ? `?${query}` : ''}`);
    return requests.map(mapBudgetRequest);
  },

  async submitBudgetRequest(requestPayload) {
    const departmentId = numericId(requestPayload.department_id || requestPayload.deptId, 'Department ID');
    const categoryId = await categoryIdFor(requestPayload.category, requestPayload.category_id);
    const title = String(requestPayload.title || '').trim();
    const justification = String(requestPayload.justification || '').trim();
    const reason = title ? `${title}\n\n${justification}` : justification;
    const request = await apiRequest('/budget-requests', {
      method: 'POST',
      body: JSON.stringify({
        department_id: departmentId,
        category_id: categoryId,
        requested_amount: Number(requestPayload.amountRequested || requestPayload.requested_amount),
        reason,
        urgency: requestPayload.urgency || 'MEDIUM',
      }),
    });
    return mapBudgetRequest(request);
  },

  async approveBudgetRequest(requestId, adminName = 'College Administrator') {
    const id = numericId(requestId, 'Budget request ID');
    const result = await apiRequest(`/budget-requests/${id}/review`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'APPROVED', review_comment: `Approved by ${adminName}` }),
    });
    return mapBudgetRequest(result.request);
  },

  async rejectBudgetRequest(requestId, reason = 'Insufficient funds', adminName = 'College Administrator') {
    const id = numericId(requestId, 'Budget request ID');
    const result = await apiRequest(`/budget-requests/${id}/review`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'REJECTED', review_comment: `${reason} (Reviewed by ${adminName})` }),
    });
    return mapBudgetRequest(result.request);
  },

  async updateDepartmentAllocation(deptId, newAllocatedAmount) {
    const id = numericId(deptId, 'Department ID');
    const amount = Number(newAllocatedAmount);
    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error('Allocation must be a valid non-negative amount.');
    }
    await apiRequest(`/departments/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ allocated_budget: amount }),
    });
    return this.getDepartmentById(id);
  },

  async getMonthlyTrends() {
    let workspace;
    try {
      workspace = JSON.parse(localStorage.getItem('smart-budget-workspace') || 'null');
    } catch {
      throw new Error('Saved workspace is invalid. Sign in again.');
    }
    const path = workspace?.user?.role === 'DEPARTMENT_ADMIN'
      ? '/analytics/department'
      : '/analytics/college';
    const analytics = await apiRequest(path);
    return (analytics.charts.monthly_expenditure || []).map((item) => ({
      month: item.month,
      amount: Number(item.total_spent) || 0,
      expenseCount: Number(item.expense_count) || 0,
    }));
  },

  async getAuditLogs() {
    const logs = await apiRequest('/audit-logs');
    return logs.map((log) => ({
      ...log,
      timestamp: log.created_at || log.timestamp,
      user: log.user_name || log.full_name || log.username || 'System',
      role: log.workspace_role || 'SYSTEM',
      details: typeof log.details === 'string' ? log.details : JSON.stringify(log.details || {}),
      ip: log.ip_address || '',
    }));
  },
};

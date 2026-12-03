# Smart College Department Budget Management System - Backend Architecture (Member 2)

Welcome to the backend architecture for the **Smart College Department Budget Management System**. This system is designed for multi-tenant college financial planning, expense tracking, automatic budget utilisation monitoring, and strict departmental privacy.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher (v24+ tested)
- **Zero Database Server Setup**: Uses SQLite via `better-sqlite3` with strict foreign key constraints and WAL mode enabled. The database auto-initializes and pre-populates realistic demo data on first launch!

### 2. Installation & Running
```bash
# Navigate to backend directory
cd backend

# Install dependencies (already installed)
npm install

# Start the API server (Runs on port 5000 by default)
npm start

# Or run in development auto-reload mode
npm run dev

# Run automated test suite verifying all 22 tests & department privacy
npm run test:api

# Reset & re-seed database with clean demo data
npm run seed
```

---

## 🔒 Security, RBAC & Department Privacy Model

### Roles Supported (Only Two Types of Access):
1. **`COLLEGE_ADMIN`**: Complete college-wide visibility (all departments, college budgets, college analytics, approval workflows).
2. **`DEPARTMENT_ADMIN`**: **Strictly isolated workspace**. Can ONLY view and manage data belonging to their own department (`req.user.department_id`).

### Strict Department Privacy Rules:
- A department admin (e.g. CSE) can **NEVER** view other departments' expenses, budgets, requests, or reports.
- Attempting to access another department's ID triggers a `403 Forbidden` response:
  ```json
  {
    "success": false,
    "message": "🚫 ACCESS RESTRICTED: You can only access your department's information."
  }
  ```
- Department admins are strictly prevented from querying college-wide analytics (`GET /api/v1/analytics/college/:id`).
- All list queries automatically inject `department_id = req.user.department_id` at the database layer.

---

## 🔑 Workspace Login & Identity (For Member 1 UI)

To keep it simple without token or password friction, user and workspace login profiles are stored directly in the database `users` table.

### Request Headers:
Frontend requests pass the active workspace identity via standard HTTP headers:

| Header | Type | Description | Example |
|---|---|---|---|
| `x-workspace-role` | String | Active role: `COLLEGE_ADMIN` or `DEPARTMENT_ADMIN` | `DEPARTMENT_ADMIN` |
| `x-department-id` | Number | Department ID (required for `DEPARTMENT_ADMIN`) | `1` (for CSE) |
| `x-college-id` | Number | College ID (default `1`) | `1` |
| `x-user-id` | Number | User ID from `users` table | `2` (Dr. Ananya Sharma) |

*Note: If no headers are passed, the API safely defaults to College Admin (`college_admin`) for demo convenience.*

### Workspace Switching Workflow (Member 1 UI):
1. **Fetch Workspaces**: `GET /api/v1/auth/workspaces` returns all available workspaces directly from the database.
2. **Select Workspace**: On clicking a card or button in the RoleWorkspace Selector, call:
   ```http
   POST /api/v1/auth/select-workspace
   Content-Type: application/json

   {
     "role": "DEPARTMENT_ADMIN",
     "department_id": 1
   }
   ```
   **What happens on the backend:**
   - Updates `last_login_at` in the `users` table in SQLite.
   - Logs an audit event in `audit_logs` table.
   - Returns the user profile and the exact headers to use for subsequent API calls.

---

## 🗄️ Database Schema & Entities

The relational database uses 9 entities with foreign keys and cascade rules:

```
colleges (id, name, code, total_budget, currency, financial_year)
   │
   ├── departments (id, college_id, name, code, description, allocated_budget)
   │      │
   │      ├── budgets (id, department_id, category_id, financial_year, allocated_amount, planned_amount, start_date, end_date, status)
   │      │
   │      ├── expenses (id, department_id, category_id, budget_id, description, amount, date, vendor, payment_method, receipt_url, status, created_by)
   │      │
   │      ├── budget_requests (id, department_id, category_id, requested_amount, reason, supporting_document, status, reviewed_by, review_comment, requested_by)
   │      │
   │      └── alerts (id, college_id, department_id, type, severity, title, message, metric_data, is_resolved)
   │
   └── users (id, username, full_name, email, role, college_id, department_id, is_active, last_login_at)

categories (id, name, description, is_default)
audit_logs (id, user_id, workspace_role, college_id, department_id, action, module, record_id, ip_address, details, created_at)
```

Schema DDL scripts are provided in:
- SQLite: `database/schema/schema.sqlite.sql`
- ANSI SQL (PostgreSQL / MySQL compatible): `database/schema/schema.sql`

---

## 📊 Pre-Populated Realistic Demo Data

The database starts populated with realistic data for **Mysuru Institute of Technology (MIT)**:

| Department | Code | Allocated Budget | Actual Expenditure | Utilisation % | Status Level |
|---|---|---|---|---|---|
| **Computer Science & Eng.** | `CSE` | ₹50,00,000 | ₹39,00,000 | **78.0%** | 🟡 `ATTENTION` |
| **Electronics & Comm. Eng.** | `ECE` | ₹40,00,000 | ₹37,60,000 | **94.0%** | 🟠 `WARNING` |
| **Mechanical Engineering** | `ME` | ₹35,00,000 | ₹23,80,000 | **68.0%** | 🟢 `HEALTHY` |
| **Civil Engineering** | `Civil`| ₹30,00,000 | ₹30,90,000 | **103.0%** | 🔴 `OVERSPENT` |
| **AI & Data Science** | `AIDS` | ₹35,00,000 | ₹15,75,000 | **45.0%** | 🟢 `HEALTHY` |

**College Total Budget**: ₹2,00,00,000 (₹2.00 Crores)  
**Total Allocated**: ₹1,90,00,000  
**College Reserve**: ₹10,00,000  

---

## 🔌 API Endpoints Reference

All endpoints are prefixed with `/api/v1`.

### 1. Authentication & Workspace (`/auth`)
- `GET /auth/workspaces`: Get all demonstration workspaces & roles.
- `POST /auth/select-workspace`: Select workspace; updates DB `last_login_at` and returns headers.
- `POST /auth/login`: Simple credential login (`username: "cse_admin"`).
- `GET /auth/me`: Get active user profile and permissions.

### 2. Colleges (`/colleges`)
- `GET /colleges`: List colleges.
- `GET /colleges/:id`: Get single college details.
- `GET /colleges/:id/summary`: College KPI summary (total budget, allocated, spent, remaining, overall utilisation %).
- `POST /colleges`: Create college (`COLLEGE_ADMIN`).
- `PUT /colleges/:id`: Update college details.

### 3. Departments (`/departments`)
- `GET /departments`: List departments (College Admin gets all 5; Dept Admin gets only their own).
- `GET /departments/:id`: Get department details (Privacy enforced).
- `GET /departments/:id/summary`: Department KPI summary & utilisation metrics.
- `POST /departments`: Create department (`COLLEGE_ADMIN`).
- `PUT /departments/:id`: Update department details.
- `DELETE /departments/:id`: Delete department.

### 4. Budgets (`/budgets`)
- `GET /budgets`: List budgets (scoped by department for Dept Admins).
- `GET /budgets/:id`: Get budget by ID.
- `GET /budgets/planned-vs-actual?department_id=1`: Planned vs Actual category breakdown with variances.
- `POST /budgets`: Allocate new category budget (`COLLEGE_ADMIN`).
- `PUT /budgets/:id`: Modify budget allocation.
- `DELETE /budgets/:id`: Delete budget.

### 5. Expenses (`/expenses`)
- `GET /expenses`: List expenses (supports filters: `department_id`, `category_id`, `start_date`, `end_date`, `search`).
- `GET /expenses/:id`: Get single expense.
- `POST /expenses`: Record new expenditure. Automatically recalculates remaining budget, updates utilisation %, and triggers alert checks!
- `PUT /expenses/:id`: Edit expense.
- `DELETE /expenses/:id`: Delete expense.

### 6. Budget Requests (`/budget-requests`)
- `GET /budget-requests`: List requests (Dept Admin sees own; College Admin sees all).
- `GET /budget-requests/:id`: Get single request.
- `POST /budget-requests`: Department submits additional fund request.
- `PUT /budget-requests/:id/review`: College Admin reviews (`status: "APPROVED" | "REJECTED"`).
  *Note: Approving automatically increases the department's allocated budget in the database!*

### 7. Overspending Alerts (`/alerts`)
- `GET /alerts`: List active and resolved alerts (scoped by department).
- `GET /alerts/:id`: Get alert details.
- `POST /alerts/check`: Re-evaluate all departments and synchronize alerts.
- `PUT /alerts/:id/resolve`: Mark alert as resolved.

### 8. Analytics & Financial Intelligence (`/analytics`)
- `GET /analytics/college`: Complete College Admin dashboard analytics (KPIs, department utilisation comparison, planned vs actual, monthly spend, category spend). **Blocked for Department Admins.**
- `GET /analytics/department/:id`: Department dashboard analytics (KPIs, category spending, monthly trend, remaining budget).
- `GET /analytics/recommendations`: Cost optimisation engine recommendations based on real expenditure data.
- `GET /analytics/reports?type=college&format=json|csv`: Download college financial report.
- `GET /analytics/reports?type=department&format=json|csv`: Download department financial report.

### 9. Audit Logs (`/audit-logs`)
- `GET /audit-logs`: List audit trail entries (Dept Admins see only their own actions; College Admin sees full audit trail).

### 10. Categories (`/categories`)
- `GET /categories`: List all 12 expenditure categories.

---

## 📝 Request & Response Examples

### Example 1: Switch Workspace
```http
POST /api/v1/auth/select-workspace
Content-Type: application/json

{
  "role": "DEPARTMENT_ADMIN",
  "department_id": 1
}
```
**Response (200 OK):**
```json
{
  "success": true,
  "message": "Active workspace switched to Dr. Ananya Sharma (HOD - CSE)",
  "data": {
    "user": {
      "id": 3,
      "username": "cse_admin",
      "full_name": "Dr. Ananya Sharma (HOD - CSE)",
      "email": "hod.cse@mit.edu",
      "role": "DEPARTMENT_ADMIN",
      "college_id": 1,
      "department_id": 1,
      "last_login_at": "2026-10-08 12:00:00"
    },
    "active_workspace": {
      "role": "DEPARTMENT_ADMIN",
      "college_id": 1,
      "department_id": 1,
      "department_code": "CSE",
      "headers": {
        "x-workspace-role": "DEPARTMENT_ADMIN",
        "x-department-id": 1,
        "x-college-id": 1,
        "x-user-id": 3
      }
    }
  }
}
```

### Example 2: Record an Expense
```http
POST /api/v1/expenses
x-workspace-role: DEPARTMENT_ADMIN
x-department-id: 1
x-user-id: 3
Content-Type: application/json

{
  "category_id": 2,
  "description": "5x Jetson Nano Developer Kits for Embedded AI Lab",
  "amount": 75000,
  "date": "2026-10-08",
  "vendor": "NVIDIA Authorized Partner India",
  "payment_method": "Bank Transfer"
}
```
**Response (201 Created):**
```json
{
  "success": true,
  "message": "Expense of ₹75,000 recorded successfully",
  "data": {
    "expense": {
      "id": 22,
      "department_id": 1,
      "category_id": 2,
      "description": "5x Jetson Nano Developer Kits for Embedded AI Lab",
      "amount": 75000,
      "date": "2026-10-08",
      "vendor": "NVIDIA Authorized Partner India",
      "status": "APPROVED"
    },
    "department_metrics": {
      "department_name": "Computer Science & Engineering",
      "allocated_budget": 5000000,
      "actual_expenditure": 3975000,
      "remaining_budget": 1025000,
      "utilisation_percentage": 79.5,
      "status_level": "ATTENTION",
      "status_color": "yellow",
      "status_emoji": "🟡",
      "formatted": {
        "allocated_budget": "₹50,00,000",
        "actual_expenditure": "₹39,75,000",
        "remaining_budget": "₹10,25,000",
        "utilisation_percentage": "79.5%"
      }
    }
  }
}
```

### Example 3: Approve Budget Request (College Admin)
```http
PUT /api/v1/budget-requests/1/review
x-workspace-role: COLLEGE_ADMIN
x-college-id: 1
x-user-id: 2
Content-Type: application/json

{
  "status": "APPROVED",
  "review_comment": "Approved by Principal Suresh Rao for final semester AI capstone work."
}
```
**Response (200 OK):**
```json
{
  "success": true,
  "message": "Budget request #1 has been approved",
  "data": {
    "request": {
      "id": 1,
      "status": "APPROVED",
      "reviewed_by": 2,
      "review_comment": "Approved by Principal Suresh Rao for final semester AI capstone work."
    },
    "updated_department_metrics": {
      "allocated_budget": 5500000,
      "remaining_budget": 1525000,
      "utilisation_percentage": 72.27,
      "formatted": {
        "allocated_budget": "₹55,00,000"
      }
    }
  }
}
```

---

## 🤝 Integration Instructions for Team Members

### For Member 1 (Frontend & UI):
1. **Workspace Switcher Component**:
   - Call `GET /api/v1/auth/workspaces` on initial load to populate the buttons/dropdown.
   - When the user clicks a workspace, call `POST /api/v1/auth/select-workspace`.
   - Store the returned `headers` in state/localStorage and attach them to every subsequent Axios/fetch request:
     ```javascript
     // Axios interceptor example:
     axios.interceptors.request.use((config) => {
       config.headers['x-workspace-role'] = activeWorkspace.role;
       config.headers['x-department-id'] = activeWorkspace.department_id || '';
       config.headers['x-college-id'] = activeWorkspace.college_id || 1;
       config.headers['x-user-id'] = activeWorkspace.user_id || '';
       return config;
     });
     ```
2. **Dashboard Data**:
   - When role is `COLLEGE_ADMIN`: Call `GET /api/v1/analytics/college` to populate college KPI cards & charts.
   - When role is `DEPARTMENT_ADMIN`: Call `GET /api/v1/analytics/department` to populate the department dashboard.
3. **Formatted Currency**:
   - The backend responses conveniently include a `formatted` object with Indian rupee symbols (e.g., `₹50,00,000`).

### For Member 3 (Budget & Expenditure Engine):
- Core calculation methods are placed in `backend/services/budget/budgetEngine.js` and `backend/services/alerts/alertEngine.js`.
- You can extend or add new threshold rules directly in `alertEngine.js` without touching the database connection or routes!

### For Member 4 (Analytics & Reports):
- Aggregations and cost-saving heuristic rules are placed in `backend/services/analytics/analyticsService.js` and `backend/services/reports/reportService.js`.
- Exporting to CSV is already implemented via `GET /api/v1/analytics/reports?format=csv`.
- You can expand the recommendation engine in `analyticsService.getCostOptimisationRecommendations`.

---

## ⚙️ Environment Variables (`.env`)

| Variable | Default Value | Description |
|---|---|---|
| `PORT` | `5000` | Port on which the Express server listens |
| `NODE_ENV` | `development` | Environment mode (`development` / `production`) |
| `DB_PATH` | `./data/college_budget.db` | Path to the SQLite database file |
| `CORS_ORIGIN` | `*` | Allowed CORS origins for frontend requests |
| `DEFAULT_COLLEGE_ID`| `1` | Default fallback college ID |
| `LOG_LEVEL` | `info` | Server console log verbosity |

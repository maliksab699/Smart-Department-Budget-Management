/**
 * Audit Logging Service
 * Records audit logs for financial actions with workspace and user tracking
 */

const auditLogModel = require('../models/auditLogModel');

function recordAudit(req, { action, module, record_id = null, department_id = null, college_id = null, details = null }) {
  try {
    const user = req.user || {};
    const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';

    let workspaceRole = user.role || 'GUEST';
    if (user.role === 'COLLEGE_ADMIN') {
      workspaceRole = 'COLLEGE ADMIN';
    } else if (user.role === 'DEPARTMENT_ADMIN') {
      const deptCode = user.department_code || (department_id ? `DEPT_${department_id}` : 'DEPARTMENT');
      workspaceRole = `${deptCode} DEPARTMENT`;
    }

    const resolvedCollegeId = college_id || user.college_id || 1;
    const resolvedDeptId = department_id !== undefined ? department_id : (user.department_id || null);

    return auditLogModel.create({
      user_id: user.id || null,
      workspace_role: workspaceRole,
      college_id: resolvedCollegeId,
      department_id: resolvedDeptId,
      action,
      module,
      record_id: record_id ? String(record_id) : null,
      ip_address: ip,
      details
    });
  } catch (err) {
    console.error('[AuditService] Failed to record audit log:', err.message);
    return null;
  }
}

module.exports = {
  recordAudit
};

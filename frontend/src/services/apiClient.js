const API_BASE = '/api/v1';
export const WORKSPACE_STORAGE_KEY = 'smart-budget-workspace';

export async function apiRequest(path, options = {}) {
  const { includeWorkspace = true, headers: extraHeaders = {}, ...requestOptions } = options;
  const headers = new Headers(extraHeaders);
  let workspace;

  if (includeWorkspace) {
    try {
      workspace = JSON.parse(localStorage.getItem(WORKSPACE_STORAGE_KEY) || 'null');
    } catch {
      throw new Error('Saved workspace is invalid. Sign in again.');
    }

    if (!workspace?.user?.id) {
      throw new Error('You are not signed in. Please sign in and try again.');
    }

    headers.set('x-workspace-role', workspace.user.role);
    headers.set('x-department-id', workspace.user.department_id || '');
    headers.set('x-college-id', workspace.user.college_id || '');
    headers.set('x-user-id', workspace.user.id);
  }

  if (requestOptions.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...requestOptions, headers });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(`Unable to reach the API at ${API_BASE}. Check that the backend is running.`);
    }
    throw error;
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok || (payload && payload.success === false)) {
    const message = payload && typeof payload === 'object'
      ? payload.message || payload.error
      : null;
    throw new Error(message || `API request failed with status ${response.status}.`);
  }

  return payload && typeof payload === 'object' && Object.hasOwn(payload, 'data')
    ? payload.data
    : payload;
}

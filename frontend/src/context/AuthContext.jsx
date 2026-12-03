import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, WORKSPACE_STORAGE_KEY } from '../services/apiClient';

const AuthContext = createContext(null);

const normalizeUser = (user) => ({
  ...user,
  name: user.full_name,
  deptId: user.department_id,
  deptCode: user.department_code,
  deptName: user.department_name,
  title: user.role === 'COLLEGE_ADMIN'
    ? 'College Administrator'
    : `Department Administrator${user.department_name ? ` - ${user.department_name}` : ''}`,
});

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(WORKSPACE_STORAGE_KEY) || 'null');
    } catch {
      return null;
    }
  });
  const [isVerifying, setIsVerifying] = useState(() => Boolean(session?.user?.id));
  const user = session?.user ? normalizeUser(session.user) : null;
  const currentRole = user?.role || null;
  const selectedDeptId = session?.selectedDeptId ?? user?.department_id ?? 1;

  useEffect(() => {
    let active = true;
    let cachedSession = null;
    try {
      cachedSession = JSON.parse(localStorage.getItem(WORKSPACE_STORAGE_KEY) || 'null');
    } catch {
      cachedSession = null;
    }

    const cachedUser = cachedSession?.user;
    if (!cachedUser?.id) {
      return undefined;
    }

    apiRequest('/auth/me')
      .then((dbUser) => {
        if (!active) return;
        const usernameMatches =
          String(dbUser?.username || '').toLowerCase() ===
          String(cachedUser.username || '').toLowerCase();
        const roleMatches = dbUser?.role === cachedUser.role;

        if (!dbUser?.id || !usernameMatches || !roleMatches) {
          localStorage.removeItem(WORKSPACE_STORAGE_KEY);
          setSession(null);
          return;
        }

        const syncedSession = {
          user: dbUser,
          selectedDeptId:
            dbUser.role === 'DEPARTMENT_ADMIN'
              ? dbUser.department_id
              : cachedSession?.selectedDeptId ?? 1,
        };
        localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(syncedSession));
        setSession(syncedSession);
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem(WORKSPACE_STORAGE_KEY);
        setSession(null);
      })
      .finally(() => {
        if (active) setIsVerifying(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (username) => {
    const result = await apiRequest('/auth/login', {
      method: 'POST',
      includeWorkspace: false,
      body: JSON.stringify({ username: username.trim() }),
    });
    if (!result?.user?.id) {
      throw new Error('The backend did not return a valid user for this account.');
    }

    const nextSession = {
      user: result.user,
      selectedDeptId: result.user.department_id || 1,
    };
    localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    return normalizeUser(result.user);
  };

  const logout = () => {
    localStorage.removeItem(WORKSPACE_STORAGE_KEY);
    setSession(null);
  };

  const setSelectedDeptId = (deptId) => {
    const numericDeptId = Number(deptId);
    if (!Number.isInteger(numericDeptId) || numericDeptId < 1) {
      throw new Error('Department ID must be a valid numeric database ID.');
    }
    const nextSession = {
      ...session,
      selectedDeptId: user?.role === 'DEPARTMENT_ADMIN'
        ? user.department_id
        : numericDeptId,
    };
    localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        currentRole,
        selectedDeptId,
        setSelectedDeptId,
        isAuthenticated: Boolean(user),
        isVerifying,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

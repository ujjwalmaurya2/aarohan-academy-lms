import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { UserProfile } from '../types/lms';
import { loadSessionUserId, saveSessionUserId } from '../data/lmsStore';
import { DEMO_PASSWORD } from '../data/seedData';
import { useData } from './DataContext';

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => { ok: boolean; user?: UserProfile; error?: string };
  loginAsDemoUser: (userId: string) => UserProfile | null;
  signup: (input: { fullName: string; email: string; password: string; batchId: string }) => {
    ok: boolean;
    user?: UserProfile;
    error?: string;
  };
  logout: () => void;
  getHomeRouteForRole: (role: UserProfile['role']) => string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { db, registerStudentAccount } = useData();
  const [sessionUserId, setSessionUserId] = useState<string | null>(() => loadSessionUserId());

  const user = useMemo(
    () => (sessionUserId ? db.users.find((u) => u.id === sessionUserId) ?? null : null),
    [db.users, sessionUserId]
  );

  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      const found = db.users.find((u) => u.email.toLowerCase() === normalized);
      if (!found) {
        return {
          ok: false,
          error: 'No account found with that email. Use one of the demo accounts listed on this page.',
        };
      }
      if (!found.isActive) {
        return { ok: false, error: 'This account has been deactivated by the administrator.' };
      }
      const expected = found.passwordDemo ?? DEMO_PASSWORD;
      if (password !== expected && password !== DEMO_PASSWORD) {
        return {
          ok: false,
          error: 'Incorrect password. In Demo Mode, the password for seeded accounts is "demo".',
        };
      }
      saveSessionUserId(found.id);
      setSessionUserId(found.id);
      return { ok: true, user: found };
    },
    [db.users]
  );

  const loginAsDemoUser = useCallback(
    (userId: string) => {
      const found = db.users.find((u) => u.id === userId);
      if (!found) return null;
      saveSessionUserId(found.id);
      setSessionUserId(found.id);
      return found;
    },
    [db.users]
  );

  const signup = useCallback(
    (input: { fullName: string; email: string; password: string; batchId: string }) => {
      const result = registerStudentAccount(input);
      if (result.ok && result.user) {
        saveSessionUserId(result.user.id);
        setSessionUserId(result.user.id);
      }
      return result;
    },
    [registerStudentAccount]
  );

  const logout = useCallback(() => {
    saveSessionUserId(null);
    setSessionUserId(null);
  }, []);

  const getHomeRouteForRole = useCallback((role: UserProfile['role']) => {
    return role === 'student' ? '/student' : '/admin';
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      loginAsDemoUser,
      signup,
      logout,
      getHomeRouteForRole,
    }),
    [user, login, loginAsDemoUser, signup, logout, getHomeRouteForRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { login as loginApi } from '../api/auth';
import { setUnauthorizedHandler } from '../api/client';
import type { AuthUser } from '../types';
import {
  clearStoredSession,
  getStoredToken,
  getStoredUser,
  isTokenExpired,
  setStoredSession,
} from '../utils/storage';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isStudent: boolean;
  isReady: boolean;
  sessionMessage: string | null;
  clearSessionMessage: () => void;
  login: (studentId: string, password: string) => Promise<AuthUser>;
  logout: (message?: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);

  const logout = useCallback((message?: string) => {
    clearStoredSession();
    setToken(null);
    setUser(null);
    if (message) {
      setSessionMessage(message);
    }
  }, []);

  useEffect(() => {
    const storedToken = getStoredToken();
    const storedUser = getStoredUser();

    if (storedToken && storedUser && !isTokenExpired(storedToken)) {
      setToken(storedToken);
      setUser(storedUser);
    } else if (storedToken) {
      clearStoredSession();
      setSessionMessage('Your session expired. Please sign in again.');
    }

    setIsReady(true);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout('Your session expired or is invalid. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const login = useCallback(async (studentId: string, password: string): Promise<AuthUser> => {
    const res = await loginApi(studentId, password);
    setStoredSession(res.token, res.user);
    setToken(res.token);
    setUser(res.user);
    setSessionMessage(null);
    return res.user;
  }, []);

  const clearSessionMessage = useCallback(() => {
    setSessionMessage(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isAdmin: user?.role === 'admin',
      isStudent: user?.role === 'user',
      isReady,
      sessionMessage,
      clearSessionMessage,
      login,
      logout,
    }),
    [user, token, isReady, sessionMessage, clearSessionMessage, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

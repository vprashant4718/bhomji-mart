import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiGetMe, apiLogin, apiLogout, setAuthToken } from '../lib/api';

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'admin' | 'customer';
  status: string;
}

interface AuthContextType {
  user: AdminUser | null;
  isLoading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const checkAuth = async () => {
    try {
      setIsLoading(true);
      const res = await apiGetMe();
      if (res.success && res.user && res.user.role === 'admin') {
        setUser(res.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = async (credentials: { email: string; password: string }) => {
    const res = await apiLogin(credentials);
    if (!res.success || res.user.role !== 'admin') {
      throw new Error('Access denied. Administrator privileges required.');
    }
    if (res.token) {
      setAuthToken(res.token);
    }
    setUser(res.user);
  };

  const logout = async () => {
    try {
      await apiLogout();
    } catch (e) {
      console.error('Logout error:', e);
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

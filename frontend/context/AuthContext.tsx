'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User } from '../lib/types';
import { api } from '../lib/api';
import { connectCustomerSocket, disconnectCustomerSocket } from '../lib/socket';
import { useToast } from './ToastContext';
import { LogoutConfirmModal } from '../components/auth/LogoutConfirmModal';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalTab: 'login' | 'register';
  openAuthModal: (tab?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, phone: string, password: string) => Promise<void>;
  requestOtp: (phone: string) => Promise<{ success: boolean; message: string; expiresIn: number; resendCooldown: number }>;
  verifyOtp: (data: { phone: string; otp: string; name?: string }) => Promise<{ isNewUser: boolean; user: any }>;
  logout: () => void; // Opens confirmation dialog
  requestLogout: () => void;
  cancelLogout: () => void;
  confirmLogout: () => Promise<void>;
  isLogoutModalOpen: boolean;
  isLoggingOut: boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const { showToast } = useToast();

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.getSession();
      if (res.success && res.user) {
        setUser(res.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (user) {
      connectCustomerSocket();
    } else {
      disconnectCustomerSocket();
    }
  }, [user]);

  const openAuthModal = (tab: 'login' | 'register' = 'login') => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const login = async (email: string, password: string) => {
    try {
      const res = await api.login({ email, password });
      if (res.success) {
        if (res.token) {
          localStorage.setItem('bm_token', res.token);
        }
        setUser(res.user);
        closeAuthModal();
      }
    } catch (err: any) {
      showToast(err.message || 'Login failed', 'error');
      throw err;
    }
  };

  const register = async (name: string, email: string, phone: string, password: string) => {
    try {
      const res = await api.register({ name, email, phone, password });
      if (res.success) {
        if (res.token) {
          localStorage.setItem('bm_token', res.token);
        }
        setUser(res.user);
        closeAuthModal();
      }
    } catch (err: any) {
      showToast(err.message || 'Registration failed', 'error');
      throw err;
    }
  };

  const requestOtp = async (phone: string) => {
    try {
      const res = await api.requestOtp(phone);
      return res;
    } catch (err: any) {
      showToast(err.message || 'Failed to send verification code', 'error');
      throw err;
    }
  };

  const verifyOtp = async (data: { phone: string; otp: string; name?: string }) => {
    try {
      const res = await api.verifyOtp(data);
      if (res.success) {
        if (res.token) {
          localStorage.setItem('bm_token', res.token);
        }
        setUser(res.user);
        closeAuthModal();
      }
      return { isNewUser: res.isNewUser, user: res.user };
    } catch (err: any) {
      showToast(err.message || 'Verification failed', 'error');
      throw err;
    }
  };

  // Opens the confirmation modal
  const requestLogout = () => {
    if (isLoggingOut) return;
    setIsLogoutModalOpen(true);
  };

  // Cancels logout and leaves user on current page
  const cancelLogout = () => {
    if (isLoggingOut) return;
    setIsLogoutModalOpen(false);
  };

  // Confirms and executes real backend logout
  const confirmLogout = async () => {
    if (isLoggingOut) return; // Prevent duplicate requests
    setIsLoggingOut(true);

    try {
      await api.logout();
    } catch (err: any) {
      console.warn('Backend logout encountered error, clearing local state safely:', err);
    } finally {
      // Clear client-side authentication tokens and storage
      try {
        localStorage.removeItem('bm_token');
        sessionStorage.clear();
      } catch (e) {
        console.error('Failed to clear storage:', e);
      }

      setUser(null);
      disconnectCustomerSocket();
      setIsLogoutModalOpen(false);
      setIsLoggingOut(false);

      showToast('You have been signed out successfully.', 'info');

      // Navigate to dedicated login route without stale cache
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
  };

  // Alias for backward compatibility
  const logout = () => {
    requestLogout();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        requestOtp,
        verifyOtp,
        logout,
        requestLogout,
        cancelLogout,
        confirmLogout,
        isLogoutModalOpen,
        isLoggingOut,
        refreshUser,
      }}
    >
      {children}
      <LogoutConfirmModal
        isOpen={isLogoutModalOpen}
        isLoading={isLoggingOut}
        onCancel={cancelLogout}
        onConfirm={confirmLogout}
      />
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

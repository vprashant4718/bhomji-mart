'use client';

import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { api } from '../../../lib/api';
import { AccountPageLayout } from '../../../components/account/AccountPageLayout';

export default function AccountSettingsPage() {
  const { user, requestLogout } = useAuth();
  const { showToast } = useToast();

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Delete account state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (!currentPassword) {
      setPasswordError('Please provide your current password');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await api.changePassword({ currentPassword, newPassword });
      if (res.success) {
        showToast('Password changed successfully!', 'success');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err: any) {
      setPasswordError(err.message || 'Failed to change password. Please check your current password.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError(null);

    if (deleteConfirmationText.trim().toUpperCase() !== 'DELETE MY ACCOUNT') {
      setDeleteError('Please type "DELETE MY ACCOUNT" exactly as prompted to confirm.');
      return;
    }

    if (!deletePassword) {
      setDeleteError('Please enter your password to authorize deletion.');
      return;
    }

    setIsDeletingAccount(true);
    try {
      const res = await api.deleteAccount({ password: deletePassword });
      if (res.success) {
        showToast('Your account has been deleted permanently.', 'info');
        localStorage.removeItem('bm_token');
        sessionStorage.clear();
        window.location.href = '/login';
      }
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete account. Please verify your password.');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  return (
    <AccountPageLayout
      title="Account & Security Settings"
      description="Manage credentials, session access, and privacy preferences."
      activeTab="settings"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Security & Password Management */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Change Password Card */}
          <section className="bg-surface-container-lowest rounded-3xl border border-surface-container p-6 sm:p-7 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-surface-container">
              <div>
                <h3 className="font-headline-sm text-lg font-bold text-on-surface">
                  Security &amp; Password
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Update your authentication password to maintain account privacy.
                </p>
              </div>
              <span className="material-symbols-outlined text-primary text-[24px]">
                lock_reset
              </span>
            </div>

            {passwordError && (
              <div className="mt-4 p-3.5 rounded-2xl bg-error-container/20 border border-error/30 text-error text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
                <span>{passwordError}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  Current Password <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest outline-none pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-primary cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    New Password (Min 6 Chars) <span className="text-error">*</span>
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Confirm New Password <span className="text-error">*</span>
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={isChangingPassword}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isChangingPassword ? (
                    <>
                      <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <span>Update Password</span>
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* Active Session & Quick Sign Out Card */}
          <section className="bg-surface-container-lowest rounded-3xl border border-surface-container p-6 sm:p-7 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-surface-container">
              <div>
                <h3 className="font-headline-sm text-lg font-bold text-on-surface">
                  Active Session
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Currently signed in on this web browser device.
                </p>
              </div>
              <span className="material-symbols-outlined text-secondary text-[24px]">
                devices
              </span>
            </div>

            <div className="mt-5 p-4 rounded-2xl bg-surface-container-low/70 border border-surface-container/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">laptop_mac</span>
                </div>
                <div>
                  <span className="font-label-md text-xs sm:text-sm font-bold text-on-surface block">
                    Current Web Session
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    Token authenticated • Secure HTTPS cookie active
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={requestLogout}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-error bg-error-container/30 hover:bg-error-container/50 text-xs font-bold transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">logout</span>
                <span>Sign Out</span>
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Account Status & Danger Zone */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Identity & Verification Status */}
          <section className="bg-surface-container-lowest rounded-3xl border border-surface-container p-6 shadow-xs">
            <h3 className="font-headline-sm text-base font-bold text-on-surface mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">verified_user</span>
              <span>Account Credentials</span>
            </h3>

            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-surface-container-low/70 border border-surface-container/60 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-on-surface block">Primary Email</span>
                  <span className="text-[11px] text-on-surface-variant">{user?.email}</span>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container/40 text-on-secondary-container text-[11px] font-bold">
                  <span className="material-symbols-outlined text-[13px]">check_circle</span>
                  <span>Active</span>
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-surface-container-low/70 border border-surface-container/60 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-on-surface block">Contact Mobile</span>
                  <span className="text-[11px] text-on-surface-variant">
                    {user?.phone ? `+91 ${user.phone}` : 'None registered'}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container/40 text-on-secondary-container text-[11px] font-bold">
                  <span className="material-symbols-outlined text-[13px]">check_circle</span>
                  <span>Verified</span>
                </span>
              </div>
            </div>
          </section>

          {/* Danger Zone: Permanent Account Deletion */}
          <section className="bg-surface-container-lowest rounded-3xl border border-error/30 p-6 shadow-xs relative overflow-hidden">
            <div className="h-1 w-full bg-error absolute top-0 left-0 right-0" />
            <div className="flex items-center gap-2 text-error mb-2">
              <span className="material-symbols-outlined text-[22px]">warning</span>
              <h3 className="font-headline-sm text-base font-bold">
                Danger Zone
              </h3>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed mb-4">
              Deleting your account permanently removes your saved addresses, past order history, and personal details. This action cannot be undone.
            </p>

            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setDeletePassword('');
                setDeleteConfirmationText('');
                setIsDeleteModalOpen(true);
              }}
              className="w-full py-2.5 px-4 rounded-xl border border-error/40 hover:bg-error-container/30 text-error text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">delete_forever</span>
              <span>Permanently Delete Account</span>
            </button>
          </section>
        </div>
      </div>

      {/* Account Deletion Modal Dialog */}
      {isDeleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeletingAccount) setIsDeleteModalOpen(false);
          }}
        >
          <div className="relative w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl border border-surface-container p-6 sm:p-7">
            <div className="w-12 h-12 rounded-2xl bg-error-container/50 text-error flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-[28px]">delete_forever</span>
            </div>

            <h3 className="font-headline-sm text-lg font-bold text-on-surface">
              Delete your Bhomji Mart account?
            </h3>
            <p className="text-xs text-on-surface-variant mt-1.5 leading-relaxed">
              This action is permanent and irreversible. All your profile information, saved addresses, and active orders will be deleted.
            </p>

            {deleteError && (
              <div className="mt-4 p-3 rounded-2xl bg-error-container/20 border border-error/30 text-error text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] shrink-0">error</span>
                <span>{deleteError}</span>
              </div>
            )}

            <form onSubmit={handleConfirmDeleteAccount} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  Type <strong>DELETE MY ACCOUNT</strong> to confirm:
                </label>
                <input
                  type="text"
                  required
                  value={deleteConfirmationText}
                  onChange={(e) => setDeleteConfirmationText(e.target.value)}
                  placeholder="DELETE MY ACCOUNT"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-error focus:bg-surface-container-lowest outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  Confirm Password <span className="text-error">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter your account password"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface text-on-surface text-xs sm:text-sm border border-surface-container focus:ring-2 focus:ring-error focus:bg-surface-container-lowest outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isDeletingAccount}
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-surface-container hover:bg-surface-container text-on-surface text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDeletingAccount}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-error text-white hover:bg-error/90 text-xs font-bold shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isDeletingAccount ? (
                    <>
                      <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <span>Permanently Delete</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AccountPageLayout>
  );
}

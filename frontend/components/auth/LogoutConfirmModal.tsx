'use client';

import React, { useEffect, useRef } from 'react';

interface LogoutConfirmModalProps {
  isOpen: boolean;
  isLoading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const LogoutConfirmModal: React.FC<LogoutConfirmModalProps> = ({
  isOpen,
  isLoading,
  onCancel,
  onConfirm,
}) => {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) {
      // Focus cancel button by default for safety
      setTimeout(() => cancelBtnRef.current?.focus(), 50);

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && !isLoading) {
          onCancel();
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-dialog-title"
      aria-describedby="logout-dialog-desc"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) {
          onCancel();
        }
      }}
    >
      <div className="relative w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl border border-surface-container overflow-hidden animate-scale-up">
        {/* Header accent strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-error via-error/80 to-amber-500" />

        <div className="p-6 sm:p-7">
          {/* Icon badge */}
          <div className="w-12 h-12 rounded-2xl bg-error-container/40 text-error flex items-center justify-center mb-4">
            <span className="material-symbols-outlined text-[26px]">logout</span>
          </div>

          {/* Title */}
          <h2
            id="logout-dialog-title"
            className="text-xl sm:text-2xl font-headline-sm font-bold text-on-surface tracking-tight"
          >
            Sign out of your account?
          </h2>

          {/* Message */}
          <p
            id="logout-dialog-desc"
            className="mt-2 text-sm text-on-surface-variant font-body-md leading-relaxed"
          >
            Are you sure you want to sign out? You may need to sign in again to access your account.
          </p>

          {/* Actions */}
          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              ref={cancelBtnRef}
              type="button"
              disabled={isLoading}
              onClick={onCancel}
              className="px-5 py-2.5 rounded-full border border-surface-container hover:bg-surface-container text-on-surface font-label-md text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={onConfirm}
              className="px-6 py-2.5 rounded-full bg-error text-white hover:bg-error/90 font-label-md text-sm font-bold shadow-xs transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Signing Out...</span>
                </>
              ) : (
                <span>Sign Out</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

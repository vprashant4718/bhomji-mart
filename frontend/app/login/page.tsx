'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const { login } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fillCredentials = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await login(email.trim(), password);
      showToast('Logged in successfully! Welcome back.', 'success');
      router.push(redirect);
    } catch (err: any) {
      setError(err.message || 'Invalid email or password. Please verify your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-surface-container-lowest p-8 sm:p-10 rounded-3xl border border-surface-container shadow-lg">
        {/* Brand Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-container/40 text-on-secondary-container font-label-sm text-label-sm font-bold uppercase tracking-wider mb-4">
            <span className="material-symbols-outlined text-[18px] text-secondary">eco</span>
            <span>Farm &amp; Fresh Express</span>
          </div>

          <h2 className="font-headline-lg text-headline-lg font-bold text-primary tracking-tight">
            Sign In to Grocery Mart
          </h2>
          <p className="font-body-md text-body-md text-on-surface-variant mt-2">
            Access your orders, saved delivery addresses, and doorstep tracking.
          </p>
        </div>

        {/* Quick Demo Credentials Helper */}
        <div className="bg-surface-container-low p-4 rounded-2xl border border-surface-container">
          <div className="flex items-center gap-2 mb-2 text-on-surface font-label-sm text-label-sm font-bold">
            <span className="material-symbols-outlined text-primary text-[18px]">key</span>
            <span>One-Click Test Accounts:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillCredentials('tanmaymk03@gmail.com', 'Password123!')}
              className="px-3 py-2 text-left bg-surface-container-lowest hover:bg-surface-container text-on-surface rounded-xl border border-surface-container text-xs transition"
            >
              <span className="font-bold block truncate">Tanmay K (Customer)</span>
              <span className="text-outline text-[11px]">tanmaymk03@gmail.com</span>
            </button>
            <button
              type="button"
              onClick={() => fillCredentials('customer@example.com', 'Password123!')}
              className="px-3 py-2 text-left bg-surface-container-lowest hover:bg-surface-container text-on-surface rounded-xl border border-surface-container text-xs transition"
            >
              <span className="font-bold block truncate">Aarav (Customer)</span>
              <span className="text-outline text-[11px]">customer@example.com</span>
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 bg-error-container text-on-error-container rounded-2xl flex items-start gap-3 text-body-sm animate-in fade-in">
            <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5">error</span>
            <div className="flex-1">
              <span className="font-bold block">Sign In Failed</span>
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Sign In Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="block font-label-md text-label-md font-bold text-on-surface mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-3 text-outline text-[20px]">
                mail
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@example.com"
                className="w-full pl-11 pr-4 py-3 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block font-label-md text-label-md font-bold text-on-surface">
                Password
              </label>
              <span className="text-xs text-secondary font-medium">
                Default: Password123!
              </span>
            </div>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-3 text-outline text-[20px]">
                lock
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-12 py-3 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3 text-outline hover:text-on-surface transition"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg font-bold transition shadow-md flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99]"
          >
            {isSubmitting ? (
              <>
                <span className="material-symbols-outlined text-[20px] animate-spin">
                  progress_activity
                </span>
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </>
            )}
          </button>
        </form>

        {/* Switch to Register */}
        <div className="text-center pt-2 border-t border-surface-container-low">
          <p className="font-body-md text-body-md text-on-surface-variant">
            Don&apos;t have an account yet?{' '}
            <Link
              href={`/register${redirect !== '/' ? `?redirect=${encodeURIComponent(redirect)}` : ''}`}
              className="text-primary font-bold hover:underline"
            >
              Create Account
            </Link>
          </p>

          <div className="mt-4 pt-4 border-t border-surface-container-low flex justify-center">
            <a
              href="http://localhost:5173"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-secondary hover:text-primary font-semibold transition"
            >
              <span className="material-symbols-outlined text-[16px]">admin_panel_settings</span>
              <span>Looking for Store Owner Admin Portal? Click here →</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-32 flex flex-col items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
            progress_activity
          </span>
          <p className="font-label-md text-label-md">Loading Sign In...</p>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

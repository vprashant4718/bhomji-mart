'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const { login, user, isLoading: isAuthLoading } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [storeName, setStoreName] = useState('Bhomji Mart');
  const [storeLogo, setStoreLogo] = useState('/images/logo.png');

  // Authenticated users must not see login screen
  useEffect(() => {
    if (!isAuthLoading && user) {
      router.replace(redirect);
    }
  }, [user, isAuthLoading, redirect, router]);

  useEffect(() => {
    api.getSettings()
      .then((res) => {
        if (res.success && res.settings) {
          if (res.settings.storeName) setStoreName(res.settings.storeName);
          if (res.settings.storeLogo) setStoreLogo(res.settings.storeLogo);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setIsSubmitting(true);

    try {
      await login(email.trim(), password);
      showToast('Logged in successfully! Welcome back.', 'success');
      router.push(redirect);
    } catch (err: any) {
      setError(err.message || 'Invalid email or password. Please verify your credentials and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-gradient-to-b from-surface-container-lowest via-surface to-surface-container-low">
      {/* Minimal Auth Top Bar */}
      <header className="w-full px-6 py-4 flex items-center justify-between border-b border-surface-container/60 bg-surface-container-lowest/80 backdrop-blur-md">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="h-10 w-10 rounded-xl bg-white flex items-center justify-center shadow-xs border border-surface-container overflow-hidden group-hover:scale-105 transition-transform p-0.5">
            <img
              src={storeLogo}
              alt={storeName}
              className="h-full w-full object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/images/logo.png';
              }}
            />
          </div>
          <div className="flex flex-col">
            <span className="font-headline-sm text-headline-sm text-primary tracking-tight leading-none font-bold">
              {storeName}
            </span>
            <span className="font-label-sm text-[10px] text-secondary leading-none uppercase tracking-widest mt-0.5 font-semibold">
              Grocery Express
            </span>
          </div>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-label-md text-on-surface-variant hover:text-primary transition-colors py-1.5 px-3 rounded-full hover:bg-surface-container"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          <span>Back to Store</span>
        </Link>
      </header>

      {/* Main Login Card Area */}
      <div className="flex-1 flex items-center justify-center py-10 px-4 sm:px-6">
        <div className="max-w-md w-full space-y-6 bg-surface-container-lowest p-8 sm:p-10 rounded-3xl border border-surface-container shadow-xl">
          {/* Header Title */}
          <div className="text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container/30 text-on-secondary-container text-xs font-bold uppercase tracking-wider mb-3">
              <span className="material-symbols-outlined text-[16px] text-secondary">lock</span>
              <span>Secure Customer Portal</span>
            </div>

            <h1 className="font-headline-lg text-2xl sm:text-3xl font-bold text-primary tracking-tight">
              Sign In to Your Account
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1.5 text-sm sm:text-base">
              Enter your credentials to access your orders, cart, and express delivery tracking.
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="p-4 bg-error-container/80 text-on-error-container rounded-2xl flex items-start gap-3 text-sm animate-in fade-in">
              <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5">error</span>
              <div className="flex-1">
                <span className="font-bold block">Unable to Sign In</span>
                <span>{error}</span>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-label-md text-sm font-bold text-on-surface mb-1.5">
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
                  placeholder="name@example.com"
                  autoComplete="email"
                  className="w-full pl-11 pr-4 py-3 bg-surface-container-low rounded-xl text-on-surface font-body-md text-sm sm:text-base border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block font-label-md text-sm font-bold text-on-surface">
                  Password
                </label>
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
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full pl-11 pr-12 py-3 bg-surface-container-low rounded-xl text-on-surface font-body-md text-sm sm:text-base border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-outline hover:text-on-surface transition"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-xs sm:text-sm text-on-surface-variant">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded text-primary focus:ring-primary border-surface-container-high"
                />
                <span>Keep me signed in</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-lg text-sm sm:text-base font-bold transition shadow-md flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99] mt-2"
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
          <div className="text-center pt-3 border-t border-surface-container-low">
            <p className="font-body-md text-sm text-on-surface-variant">
              Don&apos;t have an account yet?{' '}
              <Link
                href={`/register${redirect !== '/' ? `?redirect=${encodeURIComponent(redirect)}` : ''}`}
                className="text-primary font-bold hover:underline"
              >
                Create Account
              </Link>
            </p>
          </div>

          {/* Trust Guarantees */}
          <div className="pt-2 flex items-center justify-center gap-4 text-[11px] text-outline border-t border-surface-container-low/60">
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px] text-secondary">verified_user</span>
              <span>256-Bit SSL Encrypted</span>
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px] text-secondary">local_shipping</span>
              <span>45-Min Express Hub</span>
            </span>
          </div>
        </div>
      </div>

      {/* Auth Footer */}
      <footer className="w-full py-4 text-center text-xs text-outline border-t border-surface-container/40">
        <p>© {new Date().getFullYear()} {storeName} Grocery Express. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col items-center justify-center text-on-surface-variant">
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

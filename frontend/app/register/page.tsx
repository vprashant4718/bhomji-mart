'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const { register, user, isLoading: isAuthLoading } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [storeName, setStoreName] = useState('Bhomji Mart');
  const [storeLogo, setStoreLogo] = useState('/images/logo.png');

  // Authenticated users must not see register screen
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

    // Form validations
    if (!name.trim()) {
      setError('Please enter your full name');
      return;
    }

    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setIsSubmitting(true);

    try {
      await register(name.trim(), email.trim(), cleanPhone, password);
      showToast('Account created successfully! Welcome to Bhomji Mart.', 'success');
      router.push(redirect);
    } catch (err: any) {
      setError(err.message || 'Registration failed. An account with this email or phone may already exist.');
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

      {/* Main Register Card Area */}
      <div className="flex-1 flex items-center justify-center py-10 px-4 sm:px-6">
        <div className="max-w-md w-full space-y-6 bg-surface-container-lowest p-8 sm:p-10 rounded-3xl border border-surface-container shadow-xl">
          {/* Header Title */}
          <div className="text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container/30 text-on-secondary-container text-xs font-bold uppercase tracking-wider mb-3">
              <span className="material-symbols-outlined text-[16px] text-secondary">person_add</span>
              <span>Create Customer Account</span>
            </div>

            <h1 className="font-headline-lg text-2xl sm:text-3xl font-bold text-primary tracking-tight">
              Join Bhomji Mart
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1.5 text-sm sm:text-base">
              Get 45-minute cold-chain doorstep grocery deliveries and farm-fresh savings.
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="p-4 bg-error-container/80 text-on-error-container rounded-2xl flex items-start gap-3 text-sm animate-in fade-in">
              <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5">error</span>
              <div className="flex-1">
                <span className="font-bold block">Registration Error</span>
                <span>{error}</span>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block font-label-md text-sm font-bold text-on-surface mb-1">
                Full Name
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-2.5 text-outline text-[20px]">
                  person
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rahul Sharma"
                  autoComplete="name"
                  className="w-full pl-11 pr-4 py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-sm sm:text-base border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition"
                />
              </div>
            </div>

            <div>
              <label className="block font-label-md text-sm font-bold text-on-surface mb-1">
                Email Address
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-2.5 text-outline text-[20px]">
                  mail
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  autoComplete="email"
                  className="w-full pl-11 pr-4 py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-sm sm:text-base border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition"
                />
              </div>
            </div>

            <div>
              <label className="block font-label-md text-sm font-bold text-on-surface mb-1">
                Mobile Number (10 Digits)
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-2.5 text-outline text-[20px]">
                  call
                </span>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  autoComplete="tel"
                  className="w-full pl-11 pr-4 py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-sm sm:text-base border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition"
                />
              </div>
            </div>

            <div>
              <label className="block font-label-md text-sm font-bold text-on-surface mb-1">
                Create Password
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-2.5 text-outline text-[20px]">
                  lock
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  autoComplete="new-password"
                  className="w-full pl-11 pr-12 py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-sm sm:text-base border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-outline hover:text-on-surface transition"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <div>
              <label className="block font-label-md text-sm font-bold text-on-surface mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-2.5 text-outline text-[20px]">
                  lock_reset
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  className="w-full pl-11 pr-4 py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-sm sm:text-base border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-lg text-sm sm:text-base font-bold transition shadow-md flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99] mt-3"
            >
              {isSubmitting ? (
                <>
                  <span className="material-symbols-outlined text-[20px] animate-spin">
                    progress_activity
                  </span>
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Create Account &amp; Shop</span>
                  <span className="material-symbols-outlined text-[20px]">check</span>
                </>
              )}
            </button>
          </form>

          {/* Switch to Login */}
          <div className="text-center pt-3 border-t border-surface-container-low">
            <p className="font-body-md text-sm text-on-surface-variant">
              Already have an account?{' '}
              <Link
                href={`/login${redirect !== '/' ? `?redirect=${encodeURIComponent(redirect)}` : ''}`}
                className="text-primary font-bold hover:underline"
              >
                Sign In here
              </Link>
            </p>
          </div>

          {/* Trust Guarantees */}
          <div className="pt-2 flex items-center justify-center gap-4 text-[11px] text-outline border-t border-surface-container-low/60">
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px] text-secondary">verified_user</span>
              <span>100% Verified Organic</span>
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px] text-secondary">lock</span>
              <span>Encrypted Privacy</span>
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

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
            progress_activity
          </span>
          <p className="font-label-md text-label-md">Loading Registration...</p>
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}

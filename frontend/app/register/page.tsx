'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const { register } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      showToast('Account created successfully! Welcome to Grocery Mart.', 'success');
      router.push(redirect);
    } catch (err: any) {
      setError(err.message || 'Registration failed. An account with this email or phone may already exist.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 bg-surface-container-lowest p-8 sm:p-10 rounded-3xl border border-surface-container shadow-lg">
        {/* Brand Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-container/40 text-on-secondary-container font-label-sm text-label-sm font-bold uppercase tracking-wider mb-3">
            <span className="material-symbols-outlined text-[18px] text-secondary">eco</span>
            <span>Farm &amp; Fresh Express</span>
          </div>

          <h2 className="font-headline-lg text-headline-lg font-bold text-primary tracking-tight">
            Create Customer Account
          </h2>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1.5">
            Join for 45-minute cold-chain doorstep grocery deliveries.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 bg-error-container text-on-error-container rounded-2xl flex items-start gap-3 text-body-sm animate-in fade-in">
            <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5">error</span>
            <div className="flex-1">
              <span className="font-bold block">Registration Error</span>
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block font-label-sm text-label-sm font-bold text-on-surface mb-1">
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
                className="w-full pl-11 pr-4 py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition"
              />
            </div>
          </div>

          <div>
            <label className="block font-label-sm text-label-sm font-bold text-on-surface mb-1">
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
                placeholder="customer@example.com"
                className="w-full pl-11 pr-4 py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition"
              />
            </div>
          </div>

          <div>
            <label className="block font-label-sm text-label-sm font-bold text-on-surface mb-1">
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
                className="w-full pl-11 pr-4 py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition"
              />
            </div>
          </div>

          <div>
            <label className="block font-label-sm text-label-sm font-bold text-on-surface mb-1">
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
                className="w-full pl-11 pr-12 py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-outline hover:text-on-surface transition"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <div>
            <label className="block font-label-sm text-label-sm font-bold text-on-surface mb-1">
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
                className="w-full pl-11 pr-4 py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-4 mt-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg font-bold transition shadow-md flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99]"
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
                <span>Register &amp; Start Shopping</span>
                <span className="material-symbols-outlined text-[20px]">check</span>
              </>
            )}
          </button>
        </form>

        {/* Switch to Login */}
        <div className="text-center pt-3 border-t border-surface-container-low">
          <p className="font-body-md text-body-md text-on-surface-variant">
            Already have an account?{' '}
            <Link
              href={`/login${redirect !== '/' ? `?redirect=${encodeURIComponent(redirect)}` : ''}`}
              className="text-primary font-bold hover:underline"
            >
              Sign In here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="py-32 flex flex-col items-center justify-center text-on-surface-variant">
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

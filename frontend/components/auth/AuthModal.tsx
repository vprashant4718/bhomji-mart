'use client';

import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

export const AuthModal: React.FC = () => {
  const { isAuthModalOpen, authModalTab, closeAuthModal, openAuthModal, login, register } =
    useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (authModalTab === 'login') {
        await login(email, password);
      } else {
        await register(name, email, phone, password);
      }
      setEmail('');
      setPassword('');
      setName('');
      setPhone('');
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/50 backdrop-blur-xs animate-in fade-in">
      <div className="relative w-full max-w-md bg-surface-container-lowest rounded-2xl shadow-2xl overflow-hidden border border-surface-container">
        {/* Header with primary color */}
        <div className="bg-primary px-6 py-5 text-on-primary flex justify-between items-center relative overflow-hidden">
          <div>
            <div className="flex items-center gap-1.5 text-secondary-container text-xs font-bold uppercase tracking-wider mb-0.5">
              <span className="material-symbols-outlined text-[16px]">eco</span>
              <span>Farm &amp; Fresh</span>
            </div>
            <h3 className="font-headline-sm text-headline-sm text-on-primary font-bold">
              {authModalTab === 'login' ? 'Sign in to Grocery Mart' : 'Create Customer Account'}
            </h3>
            <p className="font-body-sm text-body-sm text-on-primary-container mt-0.5">
              {authModalTab === 'login'
                ? 'Access your saved addresses, live tracking, and quick checkout'
                : 'Join our local community for 45-min cold-chain grocery delivery'}
            </p>
          </div>
          <button
            onClick={closeAuthModal}
            className="text-on-primary/80 hover:text-on-primary p-1.5 rounded-lg hover:bg-primary-container transition"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Tab switchers */}
        <div className="flex border-b border-surface-container-low bg-surface-container-low/40">
          <button
            type="button"
            onClick={() => {
              setError(null);
              openAuthModal('login');
            }}
            className={`flex-1 py-3 font-label-md text-label-md font-bold transition border-b-2 ${
              authModalTab === 'login'
                ? 'border-primary text-primary bg-surface-container-lowest'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              openAuthModal('register');
            }}
            className={`flex-1 py-3 font-label-md text-label-md font-bold transition border-b-2 ${
              authModalTab === 'register'
                ? 'border-primary text-primary bg-surface-container-lowest'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Register
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Quick Demo Credentials for Convenience */}
          {authModalTab === 'login' && (
            <div className="bg-surface-container-low p-3 rounded-xl border border-surface-container text-xs">
              <span className="font-bold text-on-surface block mb-1">Quick Test Logins:</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('tanmaymk03@gmail.com');
                    setPassword('Password123!');
                    setError(null);
                  }}
                  className="px-2.5 py-1 bg-surface-container-lowest hover:bg-surface-container rounded-lg border border-surface-container text-on-surface font-semibold text-[11px]"
                >
                  Tanmay (Customer)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('customer@example.com');
                    setPassword('Password123!');
                    setError(null);
                  }}
                  className="px-2.5 py-1 bg-surface-container-lowest hover:bg-surface-container rounded-lg border border-surface-container text-on-surface font-semibold text-[11px]"
                >
                  Aarav (Customer)
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 bg-error-container text-on-error-container text-body-sm font-body-sm rounded-xl flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <span>{error}</span>
            </div>
          )}

          {authModalTab === 'register' && (
            <>
              <div>
                <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[18px]">
                    person
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Rahul Sharma"
                    className="w-full pl-10 pr-4 py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
                  Mobile Number
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[18px]">
                    call
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full pl-10 pr-4 py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
              Email Address
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[18px]">
                mail
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@example.com"
                className="w-full pl-10 pr-4 py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div>
            <label className="block font-label-sm text-label-sm text-on-surface font-semibold mb-1">
              Password
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[18px]">
                lock
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-surface-container-low rounded-xl text-on-surface font-body-md text-body-md border border-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 px-4 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-bold transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <span className="material-symbols-outlined text-[18px] animate-spin">
                  progress_activity
                </span>
                <span>Verifying...</span>
              </>
            ) : (
              <span>{authModalTab === 'login' ? 'Sign In' : 'Create Account'}</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

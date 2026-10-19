import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

interface LoginProps {
  onSuccess?: () => void;
}

export const Login: React.FC<LoginProps> = ({ onSuccess }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your administrator email address.');
      return;
    }
    if (!password) {
      setError('Please enter your administrator password.');
      return;
    }

    setLoading(true);

    try {
      await login({ email: cleanEmail, password });
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.message || 'Login failed. Please verify administrator credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-background font-body-md text-on-surface antialiased min-h-screen flex flex-col justify-between selection:bg-primary-fixed selection:text-on-primary-fixed">
      {/* Top Header */}
      <header className="w-full py-4 px-6 sm:px-10 flex items-center justify-between border-b border-outline-variant/20 bg-surface-container-lowest/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center border border-outline-variant/30 overflow-hidden p-0.5 shadow-xs">
            <img
              src="/images/logo.png"
              alt="Bhomji Mart"
              className="w-full h-full object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/images/logo.png';
              }}
            />
          </div>
          <div className="flex flex-col">
            <span className="font-title-md text-title-md text-primary font-bold leading-none tracking-tight">
              Bhomji Mart
            </span>
            <span className="font-label-sm text-[10px] text-secondary uppercase tracking-widest mt-0.5 font-semibold">
              Operations Console
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-on-surface-variant bg-surface-container-low px-3 py-1 rounded-full text-xs font-medium border border-outline-variant/30">
            <span className="material-symbols-outlined text-[15px] text-secondary">verified_user</span>
            <span>256-Bit SSL Encrypted</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 w-full max-w-6xl mx-auto py-8">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden shadow-2xl bg-surface-container-lowest border border-outline-variant/25">
          {/* LEFT PANEL: Enterprise Highlights */}
          <div className="lg:col-span-5 bg-gradient-to-br from-primary via-primary-container to-tertiary text-on-primary p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
            <div
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{
                backgroundImage: 'radial-gradient(circle at 2px 2px, #87c695 1px, transparent 0)',
                backgroundSize: '24px 24px',
              }}
            ></div>

            <div className="relative z-10 flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-container/40 text-on-secondary-container text-xs font-bold uppercase tracking-wider self-start">
                  <span className="material-symbols-outlined text-[16px] text-secondary-fixed">storefront</span>
                  <span>Store Control Center</span>
                </div>
                <h2 className="font-headline-md text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
                  Bhomji Mart Merchant OS
                </h2>
                <p className="font-body-md text-sm text-surface-container-highest/90 leading-relaxed">
                  Real-time inventory management, order dispatch pipeline, and hyperlocal doorstep fulfillment.
                </p>
              </div>

              {/* Feature Highlights Grid */}
              <div className="flex flex-col gap-3.5 mt-2">
                <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-secondary-container/40 text-secondary-fixed flex items-center justify-center shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[18px]">inventory_2</span>
                  </div>
                  <div>
                    <h4 className="font-label-md text-sm text-white font-bold">Catalog &amp; Stock Buffer</h4>
                    <p className="font-body-sm text-xs text-surface-container-highest/80 mt-0.5">
                      Live SKU tracking, multi-category taxonomy, and automated low-stock refill alerts.
                    </p>
                  </div>
                </div>

                <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-secondary-container/40 text-secondary-fixed flex items-center justify-center shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[18px]">local_shipping</span>
                  </div>
                  <div>
                    <h4 className="font-label-md text-sm text-white font-bold">Order Fulfillment Pipeline</h4>
                    <p className="font-body-sm text-xs text-surface-container-highest/80 mt-0.5">
                      Real-time order statuses, packing verification, and express delivery dispatch.
                    </p>
                  </div>
                </div>

                <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-secondary-container/40 text-secondary-fixed flex items-center justify-center shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[18px]">payments</span>
                  </div>
                  <div>
                    <h4 className="font-label-md text-sm text-white font-bold">Revenue &amp; Payouts</h4>
                    <p className="font-body-sm text-xs text-surface-container-highest/80 mt-0.5">
                      Online Razorpay settlements, Cash-on-Delivery reconciliation, and customer invoices.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Status */}
            <div className="relative z-10 pt-6 mt-6 flex items-center gap-2 border-t border-white/15">
              <span className="w-2.5 h-2.5 rounded-full bg-secondary-fixed animate-pulse"></span>
              <span className="font-label-sm text-xs text-white/90 font-medium">
                Store Systems Active &amp; Operational
              </span>
            </div>
          </div>

          {/* RIGHT PANEL: Authentication Form */}
          <div className="lg:col-span-7 bg-surface-container-lowest p-8 sm:p-12 flex flex-col justify-center">
            <div className="w-full max-w-md mx-auto flex flex-col gap-6">
              <div className="flex flex-col gap-1.5">
                <div className="inline-flex items-center gap-1.5 bg-surface-container-high text-on-surface-variant px-3 py-1 rounded-full self-start text-xs font-semibold">
                  <span className="material-symbols-outlined text-[15px] text-primary">admin_panel_settings</span>
                  <span>Restricted Access • Authorized Personnel</span>
                </div>
                <h1 className="font-headline-lg text-2xl sm:text-3xl font-bold text-on-surface tracking-tight mt-1">
                  Sign In to Console
                </h1>
                <p className="font-body-md text-sm text-on-surface-variant">
                  Enter your store management credentials to access the administrative dashboard.
                </p>
              </div>

              {error && (
                <div className="p-4 rounded-2xl bg-error-container/80 text-on-error-container font-body-sm text-sm flex items-start gap-2.5 animate-in fade-in">
                  <span className="material-symbols-outlined text-[20px] text-error shrink-0 mt-0.5">error</span>
                  <span>{error}</span>
                </div>
              )}

              {/* Login Form */}
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="font-label-md text-sm font-bold text-on-surface" htmlFor="admin-email">
                    Administrator Email Address
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-[18px] text-outline pointer-events-none">
                      mail
                    </span>
                    <input
                      id="admin-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@bhomjimart.com"
                      autoComplete="email"
                      className="w-full bg-surface-container-low pl-10 pr-4 py-2.5 rounded-xl font-body-md text-sm sm:text-base text-on-surface outline-none border border-outline-variant/30 focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition-all"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-label-md text-sm font-bold text-on-surface" htmlFor="admin-password">
                    Password
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-[18px] text-outline pointer-events-none">
                      lock
                    </span>
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter administrator password"
                      autoComplete="current-password"
                      className="w-full bg-surface-container-low pl-10 pr-11 py-2.5 rounded-xl font-body-md text-sm sm:text-base text-on-surface outline-none border border-outline-variant/30 focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 text-outline hover:text-on-surface transition-colors p-1"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberSession}
                      onChange={(e) => setRememberSession(e.target.checked)}
                      className="w-4 h-4 rounded text-primary accent-primary bg-surface-container-low cursor-pointer"
                    />
                    <span className="font-body-sm text-xs text-on-surface-variant">
                      Remember session
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 bg-primary hover:bg-primary-container text-on-primary font-label-lg text-sm sm:text-base font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all group cursor-pointer disabled:opacity-60 active:scale-[0.99]"
                >
                  {loading ? (
                    <>
                      <span className="material-symbols-outlined text-[18px] animate-spin">
                        progress_activity
                      </span>
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to Console</span>
                      <span className="material-symbols-outlined text-[18px] transition-transform group-hover:translate-x-0.5">
                        arrow_forward
                      </span>
                    </>
                  )}
                </button>
              </form>

              {/* Bottom Security Guarantee */}
              <div className="pt-4 border-t border-outline-variant/20 flex items-center justify-center gap-2 text-xs text-on-surface-variant">
                <span className="material-symbols-outlined text-[16px] text-secondary">shield</span>
                <span>Protected by role-based administrator session encryption</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-4 px-6 sm:px-10 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-outline-variant/20 text-xs text-on-surface-variant">
        <div>
          © {new Date().getFullYear()} Bhomji Mart Store Administration &amp; Operations. All rights reserved.
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span>Security Compliance</span>
          <span>•</span>
          <span>Server Status: Online</span>
        </div>
      </footer>
    </div>
  );
};

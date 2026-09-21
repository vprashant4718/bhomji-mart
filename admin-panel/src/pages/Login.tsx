import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

interface LoginProps {
  onSuccess?: () => void;
}

export const Login: React.FC<LoginProps> = ({ onSuccess }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('admin@grocerymart.com');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login({ email, password });
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.message || 'Login failed. Please verify administrator credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-background font-body-md text-on-surface antialiased min-h-screen flex flex-col justify-between selection:bg-primary-fixed selection:text-on-primary-fixed">
      {/* Header */}
      <header className="w-full py-space-md px-margin-mobile lg:px-margin flex items-center justify-between">
        <div className="flex items-center gap-space-sm">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
          <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
            Mart Console Access
          </span>
        </div>
        <div className="flex items-center gap-space-md">
          <div className="flex items-center gap-space-xs text-on-surface-variant bg-surface-container-low px-space-sm py-1 rounded-full shadow-[0_1px_4px_rgba(0,0,0,0.02)]">
            <span className="material-symbols-outlined text-[16px] text-secondary">lock</span>
            <span className="font-label-sm text-label-sm">256-Bit Encrypted</span>
          </div>
          <div className="flex items-center gap-1 text-on-surface-variant font-label-md text-label-md">
            <span className="material-symbols-outlined text-[16px]">help</span>
            <span>Support</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col items-center justify-center px-gutter-mobile md:px-gutter w-full max-w-7xl mx-auto py-space-md">
        <div className="flex flex-col w-full">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 rounded-xl overflow-hidden shadow-xl bg-surface-container-lowest border border-outline-variant/30">
            {/* LEFT PANEL: Enterprise Operations & Telemetry */}
            <div className="lg:col-span-6 bg-primary-container text-on-primary p-space-lg lg:p-space-xl flex flex-col justify-between relative overflow-hidden">
              <div
                className="absolute inset-0 opacity-10 pointer-events-none"
                style={{
                  backgroundImage: 'radial-gradient(circle at 2px 2px, #87c695 1px, transparent 0)',
                  backgroundSize: '28px 28px',
                }}
              ></div>
              <div className="absolute -top-32 -right-32 w-96 h-96 bg-secondary/20 rounded-full blur-3xl pointer-events-none"></div>
              <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-tertiary-container/30 rounded-full blur-2xl pointer-events-none"></div>

              <div className="relative z-10 flex flex-col gap-space-lg">
                <div className="flex flex-col gap-space-sm">
                  <div className="inline-flex items-center gap-2">
                    <div className="w-9 h-9 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center font-bold">
                      <span className="material-symbols-outlined text-[24px]">local_mall</span>
                    </div>
                    <span className="font-headline-sm text-headline-sm text-white font-bold tracking-tight">
                      Grocery Mart
                    </span>
                  </div>
                  <div className="flex items-center gap-space-xs text-on-primary-container font-label-md text-label-md uppercase tracking-wider mt-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary-fixed"></span>
                    <span>Operations Center • Merchant OS</span>
                  </div>
                </div>

                <div className="flex flex-col gap-space-xs mt-2">
                  <h2 className="font-headline-md text-headline-md text-white tracking-tight">
                    Next-Gen Urban Grocery Logistics &amp; Inventory Engine
                  </h2>
                  <p className="font-body-md text-body-md text-surface-container-highest/80 leading-relaxed">
                    Live Store Operations • Multi-Hub Management • Real-time Cold-Chain &amp; Inventory Ledger
                  </p>
                </div>

                {/* Telemetry Bento Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm mt-space-sm">
                  <div className="bg-tertiary/60 backdrop-blur-sm p-space-md rounded-lg flex flex-col justify-between border border-white/10">
                    <div className="flex items-center justify-between text-on-primary-container">
                      <span className="font-label-sm text-label-sm uppercase tracking-wide">Fulfillment SLA</span>
                      <span className="material-symbols-outlined text-[18px]">verified</span>
                    </div>
                    <div className="mt-space-sm">
                      <div className="font-headline-sm text-headline-sm text-white font-bold tracking-tight">99.98%</div>
                      <p className="font-body-sm text-body-sm text-surface-container-highest/70 mt-0.5">Across urban dark stores</p>
                    </div>
                  </div>

                  <div className="bg-tertiary/60 backdrop-blur-sm p-space-md rounded-lg flex flex-col justify-between border border-white/10">
                    <div className="flex items-center justify-between text-on-primary-container">
                      <span className="font-label-sm text-label-sm uppercase tracking-wide">Daily Volume</span>
                      <span className="material-symbols-outlined text-[18px]">payments</span>
                    </div>
                    <div className="mt-space-sm">
                      <div className="font-headline-sm text-headline-sm text-white font-bold tracking-tight">₹4.8M+</div>
                      <p className="font-body-sm text-body-sm text-surface-container-highest/70 mt-0.5">Processed GMV securely</p>
                    </div>
                  </div>

                  <div className="sm:col-span-2 bg-tertiary/60 backdrop-blur-sm p-space-md rounded-lg flex items-center justify-between gap-space-md border border-white/10">
                    <div className="flex items-center gap-space-md">
                      <div className="w-10 h-10 rounded-lg bg-surface-container-lowest/10 flex items-center justify-center text-secondary-fixed">
                        <span className="material-symbols-outlined text-[22px]">device_thermostat</span>
                      </div>
                      <div>
                        <div className="font-title-md text-title-md text-white">Cold-Chain Micro Fleet</div>
                        <div className="font-body-sm text-body-sm text-surface-container-highest/70">Transit hubs synchronized</div>
                      </div>
                    </div>
                    <span className="font-label-sm text-label-sm text-secondary-fixed bg-secondary-container/20 px-2 py-1 rounded-full uppercase tracking-wider font-semibold">
                      Live Feed
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer status */}
              <div className="relative z-10 pt-space-lg mt-space-lg flex flex-col gap-space-sm border-t border-white/10">
                <div className="flex items-center gap-space-sm text-surface-container-highest/90 font-body-sm text-body-sm">
                  <span className="material-symbols-outlined text-secondary-fixed text-[18px]">shield_with_heart</span>
                  <span>Enterprise Grade SOC-2 Type II Certified • Encrypted Network</span>
                </div>
                <div className="flex items-center gap-2 bg-black/25 px-space-sm py-1.5 rounded-full self-start">
                  <span className="w-2 h-2 rounded-full bg-secondary-fixed animate-pulse"></span>
                  <span className="font-label-sm text-label-sm text-white/90">
                    All Hub Systems Operational (Indiranagar Hub #04)
                  </span>
                </div>
              </div>
            </div>

            {/* RIGHT PANEL: Executive Access Authentication */}
            <div className="lg:col-span-6 bg-surface-container-lowest p-space-lg lg:p-space-xl flex flex-col justify-center">
              <div className="w-full max-w-md mx-auto flex flex-col gap-space-lg">
                <div className="flex flex-col gap-space-xs">
                  <div className="inline-flex items-center gap-1.5 bg-surface-container-high text-on-surface-variant px-space-sm py-1 rounded-full self-start shadow-sm">
                    <span className="material-symbols-outlined text-[15px] text-primary">gite</span>
                    <span className="font-label-sm text-label-sm text-on-surface tracking-wide uppercase">
                      Restricted Access • Authorized Personnel
                    </span>
                  </div>
                  <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight mt-1">
                    Welcome back
                  </h1>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    Sign in to manage store catalog, orders, and fulfillment.
                  </p>
                </div>

                {error && (
                  <div className="p-space-md rounded-lg bg-error-container text-on-error-container font-body-sm text-body-sm flex items-center gap-2">
                    <span className="material-symbols-outlined text-[20px] text-error">error</span>
                    <span>{error}</span>
                  </div>
                )}

                {/* Login Form */}
                <form onSubmit={handleSubmit} className="flex flex-col gap-space-md">
                  <div className="flex flex-col gap-1.5">
                    <label className="font-label-md text-label-md text-on-surface" htmlFor="corporate-email">
                      Corporate Email Address
                    </label>
                    <div className="relative flex items-center">
                      <span className="material-symbols-outlined absolute left-3 text-[18px] text-outline pointer-events-none">
                        business_center
                      </span>
                      <input
                        id="corporate-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="admin@grocerymart.com"
                        className="w-full bg-surface-container-low pl-10 pr-space-md py-2.5 rounded-lg font-body-md text-body-md text-on-surface outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition-all"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="font-label-md text-label-md text-on-surface" htmlFor="security-key">
                      Account Password
                    </label>
                    <div className="relative flex items-center">
                      <span className="material-symbols-outlined absolute left-3 text-[18px] text-outline pointer-events-none">
                        lock
                      </span>
                      <input
                        id="security-key"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter merchant credentials"
                        className="w-full bg-surface-container-low pl-10 pr-10 py-2.5 rounded-lg font-body-md text-body-md text-on-surface outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 text-outline hover:text-on-surface transition-colors p-1"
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
                        defaultChecked
                        className="w-4 h-4 rounded text-primary accent-primary bg-surface-container-low cursor-pointer"
                      />
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        Remember session
                      </span>
                    </label>
                    <span className="font-label-md text-label-md text-primary hover:text-secondary cursor-pointer">
                      Forgot Password?
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-2 bg-primary hover:bg-secondary text-on-primary font-label-lg text-label-lg py-3 px-space-md rounded-lg flex items-center justify-center gap-2 shadow-sm hover:shadow transition-all group cursor-pointer disabled:opacity-50"
                  >
                    <span>{loading ? 'Authenticating...' : 'Sign In to Console'}</span>
                    <span className="material-symbols-outlined text-[18px] transition-transform group-hover:translate-x-0.5">
                      arrow_forward
                    </span>
                  </button>
                </form>

                <div className="flex flex-col gap-space-sm pt-space-xs border-t border-outline-variant/30 mt-2">
                  <p className="font-body-sm text-body-sm text-on-surface-variant leading-normal">
                    Protected by hardware token session authentication. Default credentials:
                    <br />
                    <span className="font-semibold text-on-surface">admin@grocerymart.com / admin123</span>
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                    <span className="font-label-sm text-label-sm text-outline">
                      Server Region: ap-south-1 (Mumbai) • v2.14.0-prod
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-space-md px-margin-mobile lg:px-margin flex flex-col sm:flex-row items-center justify-between gap-space-sm">
        <div className="font-body-sm text-body-sm text-on-surface-variant">
          © 2026 Grocery Mart Logistics Inc. Operations &amp; Administration Portal.
        </div>
        <div className="flex items-center gap-space-md">
          <span className="font-body-sm text-body-sm text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer">
            Security Compliance
          </span>
          <span className="text-outline-variant text-[10px]">•</span>
          <span className="font-body-sm text-body-sm text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer">
            System Status
          </span>
        </div>
      </footer>
    </div>
  );
};

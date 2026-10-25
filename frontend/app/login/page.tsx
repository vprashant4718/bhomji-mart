'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { GroceryBackground } from '../../components/auth/GroceryBackground';

/**
 * Validates and normalizes redirect parameter to prevent open redirect vulnerabilities.
 * Only relative internal paths are permitted.
 */
function getSafeRedirect(redirectParam: string | null): string {
  if (!redirectParam) return '/';
  if (
    redirectParam.startsWith('/') &&
    !redirectParam.startsWith('//') &&
    !redirectParam.includes('://')
  ) {
    return redirectParam;
  }
  return '/';
}

/**
 * Formats a 10-digit number into standard readable 5+5 format (e.g. 98765 43210).
 */
function formatPhoneNumber(digits: string): string {
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)} ${digits.slice(5, 10)}`;
}

/**
 * Masks destination phone for display: +91 ••••• •4321
 */
function maskPhoneNumber(phoneDigits: string): string {
  if (phoneDigits.length < 10) return `+91 ${phoneDigits}`;
  return `+91 ••••• •${phoneDigits.slice(-4)}`;
}

type AuthStep = 'phone' | 'otp' | 'name_prompt';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeRedirect = getSafeRedirect(searchParams.get('redirect'));

  const { user, isLoading: isAuthLoading, requestOtp, verifyOtp } = useAuth();
  const { showToast } = useToast();

  // Step state
  const [step, setStep] = useState<AuthStep>('phone');

  // Phone input state
  const [rawPhone, setRawPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isSendSuccess, setIsSendSuccess] = useState(false);

  // OTP input state
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isVerifySuccess, setIsVerifySuccess] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);

  // New customer name step state
  const [customerName, setCustomerName] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);

  // Store metadata
  const [storeName, setStoreName] = useState('Bhomji Mart');
  const [storeLogo, setStoreLogo] = useState('/images/logo.png');

  // Input refs for 6-digit OTP fields
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);

  // Authenticated customers must not see login screen
  useEffect(() => {
    if (!isAuthLoading && user) {
      router.replace(safeRedirect);
    }
  }, [user, isAuthLoading, safeRedirect, router]);

  // Fetch store settings for official logo and name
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

  // Resend OTP countdown timer
  useEffect(() => {
    if (step !== 'otp' || resendCooldown <= 0) {
      if (resendCooldown <= 0) setCanResend(true);
      return;
    }

    setCanResend(false);
    const timer = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [step, resendCooldown]);

  // Auto-focus first OTP digit when entering OTP step
  useEffect(() => {
    if (step === 'otp') {
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 150);
    }
  }, [step]);

  // Handle phone input change with clean numeric filtering
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhoneError(null);
    const value = e.target.value.replace(/\D/g, ''); // strip non-digits
    if (value.length <= 10) {
      setRawPhone(value);
    }
  };

  // Validate phone number
  const isPhoneValid = rawPhone.length === 10 && /^[6-9]/.test(rawPhone);

  // Step 1: Submit Phone Number to Request Real Backend OTP
  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError(null);

    if (!rawPhone) {
      setPhoneError('Please enter your 10-digit mobile number.');
      phoneInputRef.current?.focus();
      return;
    }

    if (!/^[6-9]/.test(rawPhone)) {
      setPhoneError('Indian mobile numbers must start with 6, 7, 8, or 9.');
      phoneInputRef.current?.focus();
      return;
    }

    if (rawPhone.length !== 10) {
      setPhoneError('Please enter a complete 10-digit mobile number.');
      phoneInputRef.current?.focus();
      return;
    }

    setIsSendingOtp(true);

    try {
      const res = await requestOtp(rawPhone);
      setIsSendSuccess(true);
      setResendCooldown(res.resendCooldown || 30);
      setCanResend(false);
      if (res.devOtp) {
        setDevOtp(res.devOtp);
      }

      // Smooth deliberate transition (250ms)
      setTimeout(() => {
        setIsSendingOtp(false);
        setIsSendSuccess(false);
        setStep('otp');
        setOtpDigits(['', '', '', '', '', '']);
        setOtpError(null);
      }, 300);
    } catch (err: any) {
      setIsSendingOtp(false);
      setIsSendSuccess(false);
      setPhoneError(
        err.message || 'Unable to send verification code. Please verify your number and retry.'
      );
    }
  };

  // Step 2: Handle OTP Digit Input & Navigation
  const handleOtpDigitChange = (index: number, val: string) => {
    setOtpError(null);
    const cleaned = val.replace(/\D/g, '');

    // Handle single digit entry
    if (cleaned.length <= 1) {
      const nextDigits = [...otpDigits];
      nextDigits[index] = cleaned;
      setOtpDigits(nextDigits);

      // Auto-advance focus to next box
      if (cleaned && index < 5) {
        otpInputRefs.current[index + 1]?.focus();
      }

      // Auto-submit if all 6 digits filled
      if (cleaned && index === 5 && nextDigits.every((d) => d.length === 1)) {
        submitOtp(nextDigits.join(''));
      }
    }
  };

  // Handle Paste for 6-digit OTP
  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    setOtpError(null);
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);

    if (pasted.length > 0) {
      const nextDigits = [...otpDigits];
      for (let i = 0; i < 6; i++) {
        nextDigits[i] = pasted[i] || '';
      }
      setOtpDigits(nextDigits);

      // Focus appropriate input
      const targetIndex = Math.min(pasted.length, 5);
      otpInputRefs.current[targetIndex]?.focus();

      if (pasted.length === 6) {
        submitOtp(pasted);
      }
    }
  };

  // Handle Backspace and Arrow Key navigation
  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!otpDigits[index] && index > 0) {
        // Move backward and clear previous box
        const nextDigits = [...otpDigits];
        nextDigits[index - 1] = '';
        setOtpDigits(nextDigits);
        otpInputRefs.current[index - 1]?.focus();
      } else {
        const nextDigits = [...otpDigits];
        nextDigits[index] = '';
        setOtpDigits(nextDigits);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  // Submit OTP Verification to Real Backend
  const submitOtp = async (codeToVerify?: string) => {
    const completeCode = codeToVerify || otpDigits.join('');
    if (completeCode.length !== 6) {
      setOtpError('Please enter all 6 digits of your verification code.');
      return;
    }

    setIsVerifyingOtp(true);
    setOtpError(null);

    try {
      const result = await verifyOtp({
        phone: rawPhone,
        otp: completeCode,
      });

      setIsVerifySuccess(true);

      // If new customer, ask for name briefly
      if (result.isNewUser) {
        setTimeout(() => {
          setIsVerifyingOtp(false);
          setIsVerifySuccess(false);
          setStep('name_prompt');
        }, 400);
      } else {
        // Existing customer: redirect smoothly
        showToast('Signed in successfully! Welcome back to Bhomji Mart.', 'success');
        setTimeout(() => {
          router.replace(safeRedirect);
        }, 400);
      }
    } catch (err: any) {
      setIsVerifyingOtp(false);
      setIsVerifySuccess(false);
      setOtpError(err.message || 'Invalid or expired verification code. Please check and try again.');
      // Re-focus first empty or first digit
      otpInputRefs.current[0]?.focus();
    }
  };

  // Resend OTP Handler
  const handleResendOtp = async () => {
    if (!canResend || isSendingOtp) return;
    setIsSendingOtp(true);
    setOtpError(null);

    try {
      const res = await requestOtp(rawPhone);
      setResendCooldown(res.resendCooldown || 30);
      setCanResend(false);
      setOtpDigits(['', '', '', '', '', '']);
      if (res.devOtp) {
        setDevOtp(res.devOtp);
      }
      showToast('A new 6-digit code has been sent to your phone.', 'info');
      otpInputRefs.current[0]?.focus();
    } catch (err: any) {
      setOtpError(err.message || 'Failed to resend verification code. Please try again in a moment.');
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Step 3: Name Completion for Brand New Customers
  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingName(true);

    try {
      if (customerName.trim()) {
        await api.updateProfile({ name: customerName.trim() });
      }
      showToast('Welcome to Bhomji Mart!', 'success');
      router.replace(safeRedirect);
    } catch {
      // Continue to store even if optional name update encounters network delay
      router.replace(safeRedirect);
    } finally {
      setIsSavingName(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between bg-gradient-to-b from-[#f8faf8] via-[#f2f4f2] to-[#eceeec] text-on-surface antialiased selection:bg-secondary-container selection:text-on-secondary-container overflow-hidden">
      {/* Dynamic Animated Grocery Background Scene */}
      <GroceryBackground />

      {/* Official Top Bar */}
      <header className="relative z-10 w-full px-6 py-4 flex items-center justify-between border-b border-surface-container/60 bg-surface-container-lowest/80 backdrop-blur-md">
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
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-label-md text-on-surface-variant hover:text-primary transition-colors py-1.5 px-3 rounded-full hover:bg-surface-container/70 border border-transparent hover:border-surface-container"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          <span>Back to Store</span>
        </Link>
      </header>

      {/* Main Authentication Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center py-8 px-4 sm:px-6">
        <div className="max-w-md w-full bg-surface-container-lowest/95 backdrop-blur-md p-7 sm:p-9 rounded-3xl border border-surface-container shadow-2xl transition-all duration-300">

          {/* STEP 1: MOBILE NUMBER ENTRY */}
          {step === 'phone' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              {/* Header Badge & Title */}
              <div className="text-center">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container/40 text-on-secondary-container text-xs font-bold uppercase tracking-wider mb-3">
                  <span className="material-symbols-outlined text-[15px] text-secondary">local_shipping</span>
                  <span>WELCOME TO BHOMJI MART</span>
                </div>

                <h1 className="font-headline-lg text-2xl sm:text-3xl font-extrabold text-primary tracking-tight">
                  Groceries made easy.
                </h1>
                <p className="font-body-md text-on-surface-variant mt-1.5 text-sm sm:text-base leading-relaxed">
                  Enter your mobile number to sign in or create your account.
                </p>
              </div>

              {/* Inline Phone Error Alert */}
              {phoneError && (
                <div
                  role="alert"
                  className="p-3.5 bg-error-container/80 text-on-error-container rounded-2xl flex items-start gap-2.5 text-sm animate-in fade-in border border-error/20"
                >
                  <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5 text-error">
                    error
                  </span>
                  <div className="flex-1 font-medium">{phoneError}</div>
                </div>
              )}

              {/* Mobile Number Entry Form */}
              <form onSubmit={handlePhoneSubmit} noValidate className="space-y-5">
                <div>
                  <label
                    htmlFor="mobile-number-input"
                    className="block font-label-md text-xs sm:text-sm font-bold text-on-surface mb-2"
                  >
                    Mobile Number
                  </label>

                  {/* Accessible Country Prefix + Number Input */}
                  <div className="relative flex items-center rounded-2xl bg-surface-container-low border border-surface-container focus-within:border-primary focus-within:bg-surface-container-lowest focus-within:ring-2 focus-within:ring-primary/20 transition-all overflow-hidden shadow-xs">
                    {/* India Prefix Selector Badge */}
                    <div className="flex items-center gap-1.5 px-3.5 py-3.5 border-r border-surface-container bg-surface-container/40 select-none">
                      <span className="text-base" role="img" aria-label="India Flag">
                        🇮🇳
                      </span>
                      <span className="font-headline-sm text-sm sm:text-base font-bold text-on-surface">
                        +91
                      </span>
                    </div>

                    <input
                      ref={phoneInputRef}
                      id="mobile-number-input"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      value={formatPhoneNumber(rawPhone)}
                      onChange={handlePhoneChange}
                      placeholder="Enter your mobile number"
                      maxLength={11} // allows 10 digits + 1 formatting space
                      required
                      autoFocus
                      disabled={isSendingOtp}
                      aria-invalid={!!phoneError}
                      className="w-full px-4 py-3.5 bg-transparent font-headline-sm text-base sm:text-lg font-bold text-on-surface placeholder:text-outline/60 outline-none tracking-wide"
                    />

                    {rawPhone.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setRawPhone('');
                          setPhoneError(null);
                          phoneInputRef.current?.focus();
                        }}
                        className="p-2 mr-2 text-outline hover:text-on-surface transition rounded-full hover:bg-surface-container"
                        aria-label="Clear mobile number"
                      >
                        <span className="material-symbols-outlined text-[18px]">cancel</span>
                      </button>
                    )}
                  </div>

                  <p className="font-body-sm text-xs text-outline mt-1.5 ml-1">
                    We will send a 6-digit OTP code to verify your mobile number.
                  </p>
                </div>

                {/* Continue Button with Multi-State Smooth Transition */}
                <button
                  type="submit"
                  disabled={!isPhoneValid || isSendingOtp}
                  className={`w-full py-4 px-6 rounded-2xl font-label-lg text-base font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] ${
                    isPhoneValid && !isSendingOtp
                      ? 'bg-primary hover:bg-primary-container text-on-primary hover:shadow-lg'
                      : 'bg-surface-container-high text-outline cursor-not-allowed opacity-70'
                  }`}
                >
                  {isSendingOtp ? (
                    isSendSuccess ? (
                      <>
                        <span className="material-symbols-outlined text-[22px] text-secondary-fixed">
                          check_circle
                        </span>
                        <span>OTP Dispatched!</span>
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-[22px] animate-spin">
                          progress_activity
                        </span>
                        <span>Sending OTP...</span>
                      </>
                    )
                  ) : (
                    <>
                      <span>Continue</span>
                      <span className="material-symbols-outlined text-[20px] transition-transform group-hover:translate-x-1">
                        arrow_forward
                      </span>
                    </>
                  )}
                </button>
              </form>

              {/* Terms and Privacy statement */}
              <p className="text-center text-xs text-outline leading-relaxed pt-2">
                By continuing, you agree to our{' '}
                <Link href="/help" className="text-primary font-semibold hover:underline">
                  Terms of Service
                </Link>{' '}
                &amp;{' '}
                <Link href="/help" className="text-primary font-semibold hover:underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          )}

          {/* STEP 2: 6-DIGIT OTP VERIFICATION */}
          {step === 'otp' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              {/* Back to Phone Step Button */}
              <button
                type="button"
                onClick={() => {
                  setStep('phone');
                  setOtpError(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface-variant hover:text-primary transition py-1 px-2.5 -ml-2.5 rounded-full hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                <span>Change mobile number</span>
              </button>

              {/* Header Title */}
              <div className="text-center pt-1">
                <div className="w-12 h-12 rounded-2xl bg-secondary-container/40 text-secondary flex items-center justify-center mx-auto mb-3 shadow-xs">
                  <span className="material-symbols-outlined text-[24px]">sms</span>
                </div>

                <h1 className="font-headline-lg text-2xl sm:text-3xl font-extrabold text-primary tracking-tight">
                  Verify your number
                </h1>
                <p className="font-body-md text-on-surface-variant mt-1.5 text-sm sm:text-base">
                  Enter the 6-digit code sent to{' '}
                  <span className="font-bold text-on-surface">{maskPhoneNumber(rawPhone)}</span>.
                </p>
              </div>

              {/* Development Mode Helper Badge (Free Frictionless Testing) */}
              {devOtp && (
                <div className="p-3.5 bg-secondary-container/30 border border-secondary/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs sm:text-sm animate-in fade-in">
                  <div className="flex items-center gap-2 text-on-surface">
                    <span className="material-symbols-outlined text-[20px] text-secondary">
                      developer_mode
                    </span>
                    <span>
                      Dev Code:{' '}
                      <strong className="font-mono text-base tracking-widest text-primary font-bold">
                        {devOtp}
                      </strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const digits = devOtp.split('').slice(0, 6);
                      setOtpDigits(digits);
                      setOtpError(null);
                      submitOtp(devOtp);
                    }}
                    className="self-end sm:self-auto px-3 py-1.5 bg-primary text-on-primary rounded-xl font-bold text-xs hover:bg-primary-container transition shadow-xs cursor-pointer flex items-center gap-1 active:scale-95"
                  >
                    <span>Auto-fill &amp; Verify</span>
                    <span className="material-symbols-outlined text-[14px]">bolt</span>
                  </button>
                </div>
              )}

              {/* Inline OTP Error Alert */}
              {otpError && (
                <div
                  role="alert"
                  className="p-3.5 bg-error-container/80 text-on-error-container rounded-2xl flex items-start gap-2.5 text-sm animate-in fade-in border border-error/20"
                >
                  <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5 text-error">
                    error
                  </span>
                  <div className="flex-1 font-medium">{otpError}</div>
                </div>
              )}

              {/* 6 Individual Digit Inputs */}
              <div className="space-y-3">
                <div
                  className="grid grid-cols-6 gap-2 sm:gap-3 justify-center"
                  onPaste={handleOtpPaste}
                >
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpInputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                      disabled={isVerifyingOtp}
                      aria-label={`Digit ${idx + 1} of verification code`}
                      className={`w-full aspect-square text-center font-headline-lg text-xl sm:text-2xl font-bold rounded-2xl outline-none transition-all border ${
                        digit
                          ? 'border-primary bg-surface-container-lowest text-primary shadow-xs ring-2 ring-primary/20'
                          : otpError
                          ? 'border-error bg-error-container/20 text-on-error-container'
                          : 'border-surface-container bg-surface-container-low text-on-surface focus:border-primary focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20'
                      }`}
                    />
                  ))}
                </div>

                {/* Resend Cooldown Action */}
                <div className="flex items-center justify-between text-xs sm:text-sm pt-2">
                  <span className="text-outline">Didn&apos;t receive code?</span>

                  {canResend ? (
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={isSendingOtp}
                      className="font-bold text-primary hover:text-secondary hover:underline transition cursor-pointer"
                    >
                      Resend OTP
                    </button>
                  ) : (
                    <span className="font-semibold text-outline">
                      Resend in <span className="text-primary font-bold">{resendCooldown}s</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Verify & Continue Button */}
              <button
                type="button"
                onClick={() => submitOtp()}
                disabled={otpDigits.some((d) => !d) || isVerifyingOtp}
                className={`w-full py-4 px-6 rounded-2xl font-label-lg text-base font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] ${
                  otpDigits.every((d) => d) && !isVerifyingOtp
                    ? 'bg-primary hover:bg-primary-container text-on-primary hover:shadow-lg'
                    : 'bg-surface-container-high text-outline cursor-not-allowed opacity-70'
                }`}
              >
                {isVerifyingOtp ? (
                  isVerifySuccess ? (
                    <>
                      <span className="material-symbols-outlined text-[22px] text-secondary-fixed">
                        check_circle
                      </span>
                      <span>Verified!</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[22px] animate-spin">
                        progress_activity
                      </span>
                      <span>Verifying code...</span>
                    </>
                  )
                ) : (
                  <>
                    <span>Verify &amp; Continue</span>
                    <span className="material-symbols-outlined text-[20px]">verified</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* STEP 3: NEW CUSTOMER QUICK ONBOARDING (Optional Name) */}
          {step === 'name_prompt' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="text-center">
                <div className="w-12 h-12 rounded-2xl bg-primary-fixed/40 text-primary flex items-center justify-center mx-auto mb-3 shadow-xs">
                  <span className="material-symbols-outlined text-[24px]">celebration</span>
                </div>

                <h1 className="font-headline-lg text-2xl sm:text-3xl font-extrabold text-primary tracking-tight">
                  Welcome to Bhomji Mart!
                </h1>
                <p className="font-body-md text-on-surface-variant mt-1.5 text-sm sm:text-base">
                  What should we call you?
                </p>
              </div>

              <form onSubmit={handleSaveName} className="space-y-5">
                <div>
                  <label
                    htmlFor="customer-name-input"
                    className="block font-label-md text-xs sm:text-sm font-bold text-on-surface mb-2"
                  >
                    Your Full Name
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-3.5 text-outline text-[20px]">
                      person
                    </span>
                    <input
                      id="customer-name-input"
                      type="text"
                      autoFocus
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full pl-11 pr-4 py-3.5 bg-surface-container-low rounded-2xl text-on-surface font-body-md text-base border border-surface-container focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSavingName}
                  className="w-full py-4 px-6 rounded-2xl bg-primary hover:bg-primary-container text-on-primary font-label-lg text-base font-bold transition shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
                >
                  {isSavingName ? (
                    <>
                      <span className="material-symbols-outlined text-[20px] animate-spin">
                        progress_activity
                      </span>
                      <span>Setting up your cart...</span>
                    </>
                  ) : (
                    <>
                      <span>Start Shopping</span>
                      <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* Trust Guarantees */}
          <div className="pt-5 mt-6 flex items-center justify-center gap-4 text-[11px] text-outline border-t border-surface-container">
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[15px] text-secondary">verified_user</span>
              <span>256-Bit SSL Encrypted</span>
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[15px] text-secondary">local_shipping</span>
              <span>45-Min Express Hub</span>
            </span>
          </div>
        </div>
      </main>

      {/* Auth Footer */}
      <footer className="relative z-10 w-full py-4 text-center text-xs text-outline border-t border-surface-container/40 bg-surface-container-lowest/50 backdrop-blur-xs">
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

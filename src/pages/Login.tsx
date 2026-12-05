import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ArrowRight, Loader2, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthVisualPanel } from '../components/auth/AuthVisualPanel';
import { FloatingInput } from '../components/auth/FloatingInput';
import { SocialAuthButtons } from '../components/auth/SocialAuthButtons';
import { ForgotPasswordModal } from '../components/auth/ForgotPasswordModal';
import { AuthToast, AuthToastMessage } from '../components/auth/AuthToast';
import { OAuthInitiationResult } from '../services/authProviders';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REMEMBERED_EMAIL_KEY = 'optisched_remembered_email';

interface FieldErrors {
  email?: string | null;
  password?: string | null;
}

export const Login: React.FC = () => {
  const [email, setEmail] = useState<string>(() => {
    try {
      return localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY));
    } catch {
      return false;
    }
  });
  const [capsLockOn, setCapsLockOn] = useState<boolean>(false);
  const [touched, setTouched] = useState<{ email: boolean; password: boolean }>({
    email: false,
    password: false,
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isForgotOpen, setIsForgotOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<AuthToastMessage | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const { login, isAuthenticated, requestPasswordReset } = useAuth();
  const navigate = useNavigate();

  // Redirect cleanly if already authenticated via valid server session
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const showToast = useCallback((type: AuthToastMessage['type'], message: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), type, message });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const validateEmail = (value: string): string | null => {
    const trimmed = value.trim();
    if (!trimmed) return 'Email address is required.';
    if (!EMAIL_REGEX.test(trimmed)) return 'Enter a valid email address.';
    return null;
  };

  const validatePassword = (value: string): string | null => {
    if (!value) return 'Password is required.';
    if (value.length < 6) return 'Password must be at least 6 characters.';
    return null;
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (touched.email) {
      setFieldErrors((prev) => ({ ...prev, email: validateEmail(value) }));
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (touched.password) {
      setFieldErrors((prev) => ({ ...prev, password: validatePassword(value) }));
    }
  };

  const handleCapsLockCheck = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLockOn(e.getModifierState('CapsLock'));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    setTouched({ email: true, password: true });
    setFieldErrors({ email: emailError, password: passwordError });

    if (emailError) {
      emailRef.current?.focus();
      return;
    }
    if (passwordError) {
      passwordRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const result = await login(normalizedEmail, password, rememberMe);

      if (result.success) {
        // Persist only the non-sensitive email convenience preference (never passwords or tokens)
        try {
          if (rememberMe) {
            localStorage.setItem(REMEMBERED_EMAIL_KEY, normalizedEmail);
          } else {
            localStorage.removeItem(REMEMBERED_EMAIL_KEY);
          }
        } catch {
          // Ignore storage restrictions
        }

        showToast('success', 'Signed in successfully. Opening your workspace...');
        window.setTimeout(() => {
          navigate('/dashboard', { replace: true });
        }, 420);
      } else {
        const msg = result.error || 'Invalid email or password.';
        setFieldErrors({ password: msg });
        showToast('error', msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOAuthResult = (result: OAuthInitiationResult) => {
    showToast(result.started ? 'info' : 'info', result.message);
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 font-sans grid grid-cols-1 lg:grid-cols-12">
      {/* Left Section: Brand, Welcome Back, Abstract 3D Visual & Tagline */}
      <div className="lg:col-span-6 xl:col-span-7 flex flex-col">
        <AuthVisualPanel />
      </div>

      {/* Right Section: Glassmorphic Login Card */}
      <main className="lg:col-span-6 xl:col-span-5 relative flex flex-col justify-between min-h-screen px-5 py-8 sm:px-10 sm:py-12 overflow-hidden">
        {/* Subtle Glassmorphism Ambient Backing on Right Surface */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/4 right-[-10%] w-80 h-80 rounded-full bg-blue-600/10 blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-12 left-[-10%] w-72 h-72 rounded-full bg-indigo-500/8 blur-[100px]"
        />

        {/* Mobile / Tablet Compact Header */}
        <header className="relative z-10 flex items-center justify-between lg:hidden mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-slate-900 border border-slate-800 flex items-center justify-center">
              <svg
                viewBox="0 0 20 20"
                className="w-4 h-4 text-slate-100"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="square"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="6" height="6" />
                <rect x="11" y="3" width="6" height="4" />
                <rect x="3" y="11" width="4" height="6" />
                <rect x="9" y="9" width="8" height="8" stroke="#60a5fa" />
              </svg>
            </div>
            <div>
              <span className="text-sm font-semibold text-white tracking-tight block">
                OptiSched-X
              </span>
              <span className="text-[11px] text-slate-400 block">
                Welcome Back &middot; Sign in to continue
              </span>
            </div>
          </div>
        </header>

        {/* Centered Frosted Glass Login Card */}
        <div className="relative z-10 w-full max-w-[420px] mx-auto my-auto animate-auth-slide-up">
          <div className="rounded-xl border border-slate-800/90 bg-slate-900/75 backdrop-blur-xl shadow-[0_24px_64px_-24px_rgba(0,0,0,0.75)] ring-1 ring-inset ring-white/[0.04] p-6 sm:p-8">
            <div className="mb-6 space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                Sign In to Your Account
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Enter your credentials to access your scheduling workbench and fleet telemetry.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-1.5">
              <FloatingInput
                ref={emailRef}
                id="login-email"
                name="email"
                type="email"
                label="Email address"
                autoComplete="email"
                value={email}
                error={fieldErrors.email}
                disabled={isSubmitting}
                leftIcon={<Mail className="w-4 h-4" />}
                onChange={(e) => handleEmailChange(e.target.value)}
                onBlur={() => {
                  setTouched((prev) => ({ ...prev, email: true }));
                  setFieldErrors((prev) => ({ ...prev, email: validateEmail(email) }));
                }}
              />

              <FloatingInput
                ref={passwordRef}
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                label="Password"
                autoComplete="current-password"
                value={password}
                error={fieldErrors.password}
                helperHint={capsLockOn ? 'Caps Lock is active.' : null}
                disabled={isSubmitting}
                leftIcon={<Lock className="w-4 h-4" />}
                onChange={(e) => handlePasswordChange(e.target.value)}
                onKeyUp={handleCapsLockCheck}
                onKeyDown={handleCapsLockCheck}
                onBlur={() => {
                  setCapsLockOn(false);
                  setTouched((prev) => ({ ...prev, password: true }));
                  setFieldErrors((prev) => ({ ...prev, password: validatePassword(password) }));
                }}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    disabled={isSubmitting}
                    className="p-1.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                }
              />

              {/* Remember Me + Forgot Password Row */}
              <div className="flex items-center justify-between gap-3 pt-0.5 pb-4">
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none group">
                  <span className="relative flex items-center justify-center">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      disabled={isSubmitting}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="peer sr-only"
                    />
                    <span className="w-4 h-4 rounded-[4px] border border-slate-700 bg-slate-950 transition-colors peer-checked:bg-blue-600 peer-checked:border-blue-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500/60 flex items-center justify-center">
                      {rememberMe && <Check className="w-3 h-3 text-white stroke-[3]" />}
                    </span>
                  </span>
                  <span className="text-xs text-slate-300 group-hover:text-white transition-colors">
                    Remember me
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => setIsForgotOpen(true)}
                  disabled={isSubmitting}
                  className="text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors focus-visible:outline-none focus-visible:underline"
                >
                  Forgot password?
                </button>
              </div>

              {/* Primary Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="group w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 disabled:opacity-65 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="relative my-6" role="separator">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-800" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-slate-900 px-3 text-[10px] font-medium tracking-[0.14em] uppercase text-slate-500">
                  OR CONTINUE WITH
                </span>
              </div>
            </div>

            {/* Social Authentication Providers */}
            <SocialAuthButtons disabled={isSubmitting} onProviderResult={handleOAuthResult} />

            {/* Registration Link */}
            <p className="mt-6 text-center text-xs text-slate-400">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="text-blue-400 hover:text-blue-300 font-medium transition-colors hover:underline focus-visible:outline-none focus-visible:underline"
              >
                Sign Up
              </Link>
            </p>
          </div>
        </div>

        {/* Subtle Footer */}
        <footer className="relative z-10 mt-8 text-center text-[11px] text-slate-500">
          OptiSched-X &middot; Encrypted session transport
        </footer>
      </main>

      {/* Forgot Password Modal */}
      <ForgotPasswordModal
        isOpen={isForgotOpen}
        initialEmail={email}
        onClose={() => setIsForgotOpen(false)}
        onSubmitReset={async (targetEmail) => {
          const res = await requestPasswordReset(targetEmail);
          if (res.success) {
            showToast('info', 'Password recovery request processed.');
          }
          return res;
        }}
      />

      {/* Auth Notification Toast */}
      <AuthToast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
};

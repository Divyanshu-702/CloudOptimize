import React, { useState, useEffect, useRef } from 'react';
import { X, Mail, CheckCircle2, Loader2, ArrowLeft } from 'lucide-react';
import { FloatingInput } from './FloatingInput';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  initialEmail?: string;
  onClose: () => void;
  onSubmitReset: (email: string) => Promise<{ success: boolean; message?: string; error?: string }>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  initialEmail = '',
  onClose,
  onSubmitReset,
}) => {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setEmail(initialEmail);
      setError(null);
      setSubmittedMessage(null);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen, initialEmail]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Enter the email address associated with your account.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setError('Enter a valid email address.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const result = await onSubmitReset(trimmed);
      if (result.success) {
        setSubmittedMessage(
          result.message ||
            'If an account exists for that email address, reset instructions have been sent.'
        );
      } else {
        setError(result.error || 'Unable to process reset request.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-auth-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="forgot-password-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md rounded-xl border border-slate-800 bg-slate-900/95 backdrop-blur-xl shadow-2xl p-6 sm:p-7 animate-auth-slide-up">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close password recovery dialog"
          className="absolute top-4 right-4 p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
        >
          <X className="w-4 h-4" />
        </button>

        {!submittedMessage ? (
          <div className="space-y-5">
            <div className="space-y-1.5 pr-6">
              <h2
                id="forgot-password-title"
                className="text-lg font-semibold text-white tracking-tight"
              >
                Reset your password
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Enter your work email and we will send secure recovery instructions if an account matches.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-3">
              <FloatingInput
                ref={inputRef}
                id="reset-email"
                type="email"
                label="Work email address"
                autoComplete="email"
                value={email}
                error={error}
                leftIcon={<Mail className="w-4 h-4" />}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
              />

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-800 bg-slate-950 hover:bg-slate-800 text-xs font-medium text-slate-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-all active:scale-[0.985] disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{submitting ? 'Sending...' : 'Send reset link'}</span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <h2
                  id="forgot-password-title"
                  className="text-lg font-semibold text-white tracking-tight"
                >
                  Check your inbox
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">{submittedMessage}</p>
                <p className="text-[11px] text-slate-500 font-mono">{email.trim()}</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setSubmittedMessage(null)}
                className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
              >
                Try another email
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-all active:scale-[0.985]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

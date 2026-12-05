import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface AuthToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AuthToastProps {
  toast: AuthToastMessage | null;
  onDismiss: () => void;
}

export const AuthToast: React.FC<AuthToastProps> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const styles = {
    success: 'border-emerald-500/35 bg-slate-900/95 text-emerald-300',
    error: 'border-rose-500/35 bg-slate-900/95 text-rose-300',
    info: 'border-blue-500/35 bg-slate-900/95 text-slate-200',
  };

  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
    error: <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />,
    info: <Info className="w-4 h-4 text-blue-400 shrink-0" />,
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-5 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)] animate-auth-slide-up"
    >
      <div
        className={`flex items-start gap-2.5 px-4 py-3 rounded-lg border backdrop-blur-xl shadow-2xl text-xs leading-relaxed ${styles[toast.type]}`}
      >
        <span className="mt-0.5">{icons[toast.type]}</span>
        <p className="flex-1 text-slate-100">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="text-slate-400 hover:text-white transition-colors shrink-0 p-0.5"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

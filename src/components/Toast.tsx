import React from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';

interface ToastProps {
  message: string;
  type?: 'success' | 'info' | 'warning' | 'error';
  onClose?: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'success', onClose }) => {
  const getStyle = () => {
    switch (type) {
      case 'success':
        return 'bg-emerald-950 border-emerald-700 text-emerald-200';
      case 'warning':
        return 'bg-amber-950 border-amber-700 text-amber-200';
      case 'error':
        return 'bg-rose-950 border-rose-700 text-rose-200';
      default:
        return 'bg-blue-950 border-blue-700 text-blue-200';
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-rose-400 shrink-0" />;
      default:
        return <Info className="w-4 h-4 text-blue-400 shrink-0" />;
    }
  };

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 px-4 py-3 border rounded-xl shadow-2xl text-xs font-sans flex items-center gap-3 animate-in fade-in slide-in-from-bottom-5 duration-200 max-w-md ${getStyle()}`}
    >
      {getIcon()}
      <span className="flex-1 font-medium">{message}</span>
      {onClose && (
        <button onClick={onClose} className="p-0.5 hover:opacity-80">
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

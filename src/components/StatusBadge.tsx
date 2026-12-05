import React from 'react';
import { VMStatus } from '../types';

interface StatusBadgeProps {
  status: VMStatus;
  showIcon?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, showIcon = true }) => {
  const styles: Record<string, { dot: string; text: string }> = {
    Running: { dot: 'bg-emerald-500', text: 'text-emerald-400' },
    Stopped: { dot: 'bg-slate-500', text: 'text-slate-400' },
    Warning: { dot: 'bg-amber-500', text: 'text-amber-400' },
    Critical: { dot: 'bg-rose-500', text: 'text-rose-400' },
  };

  const active = styles[status] ?? { dot: 'bg-slate-500', text: 'text-slate-300' };

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${active.text}`}>
      {showIcon && <span className={`w-1.5 h-1.5 rounded-full ${active.dot}`} />}
      <span>{status}</span>
    </span>
  );
};

import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive?: boolean;
    label?: string;
  };
  colorScheme?: 'blue' | 'emerald' | 'amber' | 'rose' | 'purple' | 'slate';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
}) => {
  return (
    <div className="p-4 sm:p-5 bg-slate-900 border border-slate-800 rounded-lg transition-colors hover:border-slate-700">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-xs font-medium text-slate-400 truncate">{title}</span>
        <Icon className="w-4 h-4 text-slate-500 shrink-0" />
      </div>

      <div className="text-2xl font-semibold text-white font-mono tracking-tight tabular-nums">
        {value}
      </div>

      {(subtitle || trend) && (
        <div className="flex items-center justify-between gap-2 text-xs mt-2">
          {subtitle && <span className="text-slate-500 truncate">{subtitle}</span>}

          {trend && (
            <div
              className={`inline-flex items-center gap-1 font-mono tabular-nums text-[11px] font-medium shrink-0 ${
                trend.isPositive ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {trend.isPositive ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              <span>{trend.value}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

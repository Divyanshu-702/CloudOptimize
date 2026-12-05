import React from 'react';
import { DollarSign, TrendingDown, Cpu, AlertTriangle, Leaf, Zap } from 'lucide-react';
import { FleetSummary } from '../types/vm';

interface OverviewCardsProps {
  summary: FleetSummary;
  appliedSavings: number;
}

export const OverviewCards: React.FC<OverviewCardsProps> = ({ summary, appliedSavings }) => {
  const netMonthlyCost = (summary?.totalMonthlySpend || 0) - (appliedSavings || 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
      {/* Total Spend */}
      <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-xl shadow-sm relative overflow-hidden">
        <div className="flex items-center justify-between text-slate-400 mb-1">
          <span className="text-xs font-medium">Monthly Compute Spend</span>
          <DollarSign className="w-4 h-4 text-slate-400" />
        </div>
        <div className="text-2xl font-bold text-white font-mono tabular-nums">
          ${(netMonthlyCost || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
          <span className="text-slate-300">Baseline: ${(summary?.totalMonthlySpend || 0).toFixed(2)}</span>
          {(appliedSavings || 0) > 0 && (
            <span className="text-emerald-400 font-semibold font-mono">(-${(appliedSavings || 0).toFixed(0)})</span>
          )}
        </div>
      </div>

      {/* Potential Monthly Savings */}
      <div className="p-4 bg-slate-900/90 border border-emerald-900/50 rounded-xl shadow-sm relative overflow-hidden">
        <div className="flex items-center justify-between text-emerald-400 mb-1">
          <span className="text-xs font-medium">Identified Rightsizing Savings</span>
          <TrendingDown className="w-4 h-4 text-emerald-400" />
        </div>
        <div className="text-2xl font-bold text-emerald-400 font-mono tabular-nums">
          ${(summary?.potentialMonthlySavings || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <div className="text-xs text-emerald-500/80 mt-1 font-mono">
          {summary.savingsPercentage.toFixed(1)}% reduction opportunity
        </div>
      </div>

      {/* Overprovisioned & Idle Waste Count */}
      <div className="p-4 bg-slate-900/90 border border-amber-900/40 rounded-xl shadow-sm">
        <div className="flex items-center justify-between text-amber-400 mb-1">
          <span className="text-xs font-medium">Sub-optimal Instances</span>
          <AlertTriangle className="w-4 h-4 text-amber-400" />
        </div>
        <div className="text-2xl font-bold text-slate-100 font-mono tabular-nums">
          {summary.overprovisionedCount + summary.idleCount}{' '}
          <span className="text-xs font-normal text-slate-400">/ {summary.totalVms} VMs</span>
        </div>
        <div className="text-xs text-slate-400 mt-1 flex items-center gap-2">
          <span className="text-amber-300 font-mono">{summary.overprovisionedCount} overprovisioned</span>
          <span>·</span>
          <span className="text-slate-400 font-mono">{summary.idleCount} idle</span>
        </div>
      </div>

      {/* Underprovisioned Bottlenecks */}
      <div className="p-4 bg-slate-900/90 border border-rose-900/40 rounded-xl shadow-sm">
        <div className="flex items-center justify-between text-rose-400 mb-1">
          <span className="text-xs font-medium">Performance Bottlenecks</span>
          <Zap className="w-4 h-4 text-rose-400" />
        </div>
        <div className="text-2xl font-bold text-rose-400 font-mono tabular-nums">
          {summary.underprovisionedCount}{' '}
          <span className="text-xs font-normal text-slate-400">VMs throttled</span>
        </div>
        <div className="text-xs text-slate-400 mt-1">
          Requires capacity upsize to avoid outages
        </div>
      </div>

      {/* Carbon Reduction */}
      <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-xl shadow-sm">
        <div className="flex items-center justify-between text-emerald-400 mb-1">
          <span className="text-xs font-medium">Carbon Emissions Saved</span>
          <Leaf className="w-4 h-4 text-emerald-400" />
        </div>
        <div className="text-2xl font-bold text-slate-100 font-mono tabular-nums">
          {summary.co2SavingsKg.toFixed(0)} <span className="text-xs text-slate-400">kg CO2e/mo</span>
        </div>
        <div className="text-xs text-slate-400 mt-1">
          Equivalent to ~{(summary.co2SavingsKg * 0.024).toFixed(1)} trees planted
        </div>
      </div>
    </div>
  );
};

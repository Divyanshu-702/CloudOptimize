import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Clock, Cpu, ArrowRight } from 'lucide-react';
import { OptimizationRecommendation } from '../types';
import { OptimizationModal } from '../components/OptimizationModal';
import { ResourceSchedulerModal } from '../components/ResourceSchedulerModal';
import { useOptimization, useResourceScheduler } from '../hooks';

export const Optimization: React.FC = () => {
  const {
    filteredOptimizations,
    selectedCategory,
    setSelectedCategory,
    kpis,
    applyOptimization,
  } = useOptimization();
  const { summary: schedulerSummary } = useResourceScheduler();
  const [activeModalOpt, setActiveModalOpt] = useState<OptimizationRecommendation | null>(null);
  const [isSchedulerOpen, setIsSchedulerOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <h2 className="text-lg font-semibold text-white tracking-tight">
            Resource Rightsizing & Cost Control
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Review underutilized instances, idle storage allocations, and scheduling windows to reduce monthly infrastructure spend.
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0 border-t md:border-t-0 md:border-l border-slate-800 pt-3 md:pt-0 md:pl-6">
          <div>
            <div className="text-[11px] text-slate-400">Potential Monthly Savings</div>
            <div className="text-2xl font-mono tabular-nums font-semibold text-emerald-400 mt-0.5">
              ₹{(kpis.potentialMonthlySavings || 0).toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Open Actions</div>
            <div className="text-2xl font-mono tabular-nums font-semibold text-white mt-0.5">
              {filteredOptimizations.length}
            </div>
          </div>
        </div>
      </div>

      {/* Scheduling Policy Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-white">
                OptiSched-X Scheduling Policies
              </h3>
              <span className="text-xs text-slate-500">&middot;</span>
              <span className="text-xs font-mono tabular-nums text-amber-400">
                {schedulerSummary?.activeSchedulesCount || 0} active off-hours schedules
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Schedule non-production nodes during off-hours or benchmark task allocations with the Hybrid HCF + SJF + RR simulator.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/scheduler"
            className="px-3.5 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 font-medium text-xs rounded-md transition-colors inline-flex items-center gap-1.5"
          >
            <Cpu className="w-3.5 h-3.5 text-blue-400" />
            <span>Hybrid Workbench</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
          </Link>
          <button
            onClick={() => setIsSchedulerOpen(true)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded-md transition-colors"
          >
            Configure Off-Hours Schedules
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="border-b border-slate-800 flex items-center gap-5 overflow-x-auto">
        {(['ALL', 'Cost Saving', 'Performance', 'Idle Resources', 'High Priority'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`pb-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              selectedCategory === cat
                ? 'border-blue-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {cat === 'ALL' ? 'All Categories' : cat}
          </button>
        ))}
      </div>

      {/* Recommendations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredOptimizations.length === 0 ? (
          <div className="col-span-2 p-10 bg-slate-900 border border-slate-800 rounded-lg text-center space-y-2">
            <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto" />
            <h3 className="text-sm font-semibold text-white">No Pending Recommendations</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              All virtual machines in this category are currently sized appropriately.
            </p>
          </div>
        ) : (
          filteredOptimizations.map((opt) => (
            <div
              key={opt.id}
              className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-4 hover:border-slate-700 transition-colors flex flex-col justify-between"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-mono font-semibold text-white">
                    {opt.vmName}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      opt.priority === 'High' ? 'text-rose-400' : 'text-amber-400'
                    }`}
                  >
                    {opt.priority} priority
                  </span>
                </div>

                {/* Inline Utilization & Spec Comparison */}
                <div className="grid grid-cols-2 gap-4 py-3 border-y border-slate-800 text-xs">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Current Configuration</span>
                    <span className="font-mono text-slate-200 block mt-0.5 truncate">
                      {opt.currentConfig}
                    </span>
                    <span className="font-mono tabular-nums text-slate-400 block mt-0.5">
                      ₹{(opt.currentCostMonthly || 0).toLocaleString()}/mo &middot; CPU {opt.metrics.cpuPercent}%
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-emerald-400 block">Recommended Target</span>
                    <span className="font-mono text-white block mt-0.5 truncate">
                      {opt.recommendedConfig}
                    </span>
                    <span className="font-mono tabular-nums text-emerald-400 block mt-0.5">
                      ₹{(opt.recommendedCostMonthly || 0).toLocaleString()}/mo &middot; RAM {opt.metrics.ramPercent}%
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">{opt.reason}</p>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] text-slate-500 block">Estimated Savings</span>
                  <span className="text-base font-mono tabular-nums font-semibold text-emerald-400">
                    ₹{(opt.potentialSavingsMonthly || 0).toLocaleString()}
                    <span className="text-xs text-slate-500 font-normal">/mo</span>
                  </span>
                </div>

                <button
                  onClick={() => setActiveModalOpt(opt)}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded-md transition-colors"
                >
                  Apply Recommendation
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <OptimizationModal
        optimization={activeModalOpt}
        isOpen={!!activeModalOpt}
        onClose={() => setActiveModalOpt(null)}
        onConfirm={(optId) => applyOptimization(optId)}
      />

      <ResourceSchedulerModal
        isOpen={isSchedulerOpen}
        onClose={() => setIsSchedulerOpen(false)}
      />
    </div>
  );
};

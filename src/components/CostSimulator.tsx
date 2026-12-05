import React, { useState } from 'react';
import { Sliders, DollarSign, Calendar, Zap, HardDrive, Cpu, TrendingDown, ArrowRight, ShieldCheck } from 'lucide-react';
import { VmInstance, CostSimulatorConfig } from '../types/vm';

interface CostSimulatorProps {
  vms: VmInstance[];
}

export const CostSimulator: React.FC<CostSimulatorProps> = ({ vms }) => {
  const [config, setConfig] = useState<CostSimulatorConfig>({
    riCoveragePercent: 40,
    spotRatioPercent: 25,
    autoShutdownNonProd: true,
    purgeUnattachedDisks: true,
    gravitonMigrationPercent: 50,
  });

  // Calculate total raw baseline monthly spend
  const totalBaseSpend = vms.reduce((sum, v) => sum + v.monthlyCost + (v.unattachedDiskCost || 0), 0);

  // Calculate simulation adjustments
  const nonProdVms = vms.filter((v) => v.tags.environment === 'Development' || v.tags.environment === 'Staging' || v.tags.environment === 'QA');
  const nonProdSpend = nonProdVms.reduce((sum, v) => sum + v.monthlyCost, 0);

  const unattachedDiskSpend = vms.reduce((sum, v) => sum + (v.unattachedDiskCost || 0), 0);

  // Savings calculations
  // 1. RI/CUD Coverage: Applies ~35% discount to specified ratio of total compute
  const riSavings = (totalBaseSpend * (config.riCoveragePercent / 100)) * 0.35;

  // 2. Spot Instance Ratio: Applies ~65% discount to stateless/dev workloads
  const spotSavings = (totalBaseSpend * (config.spotRatioPercent / 100)) * 0.65;

  // 3. Auto-shutdown non-prod: Saves ~32% of non-prod compute spend (12h/day + weekend off)
  const shutdownSavings = config.autoShutdownNonProd ? nonProdSpend * 0.32 : 0;

  // 4. Purge unattached disks: 100% savings on orphaned disk cost
  const diskSavings = config.purgeUnattachedDisks ? unattachedDiskSpend : 0;

  // 5. Graviton/ARM Migration: 20% savings on converted instances
  const gravitonSavings = (totalBaseSpend * (config.gravitonMigrationPercent / 100)) * 0.20;

  const totalSimulatedSavings = Math.min(totalBaseSpend * 0.75, riSavings + spotSavings + shutdownSavings + diskSavings + gravitonSavings);
  const simulatedMonthlySpend = totalBaseSpend - totalSimulatedSavings;
  const annualSavings = totalSimulatedSavings * 12;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs uppercase tracking-wider mb-1">
            <Sliders className="w-4 h-4" /> FinOps Scenario Modeler
          </div>
          <h2 className="text-xl font-bold text-white font-mono">Cloud Cost & Rightsizing Simulator</h2>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Adjust commitment tiers, spot migration ratios, and automated shutdown schedules to model instant ROI across your multi-cloud virtual machine fleet.
          </p>
        </div>

        <div className="p-4 bg-emerald-950/60 border border-emerald-800/80 rounded-xl text-right shrink-0">
          <div className="text-[11px] font-medium text-emerald-400 uppercase tracking-wider">Simulated Annual Savings</div>
          <div className="text-2xl font-bold text-emerald-300 font-mono tabular-nums">
            ${(annualSavings || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            <span className="text-xs text-slate-400 font-normal"> /yr</span>
          </div>
          <div className="text-[11px] text-emerald-400/80 mt-0.5 font-mono">
            -${totalSimulatedSavings.toFixed(0)}/mo ({((totalSimulatedSavings / totalBaseSpend) * 100).toFixed(1)}% reduction)
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls Column */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 border-b border-slate-800 pb-3">
            Simulation Parameters & Levers
          </h3>

          {/* Slider 1: RI / CUD Coverage */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
                Reserved Instance / CUD Coverage
              </label>
              <span className="font-mono text-indigo-400 font-bold">{config.riCoveragePercent}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={config.riCoveragePercent}
              onChange={(e) => setConfig({ ...config, riCoveragePercent: Number(e.target.value) })}
              className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <p className="text-[11px] text-slate-400">
              Commits baseline steady-state workloads to 1-Year or 3-Year Savings Plans (yielding ~35% cost reduction).
            </p>
          </div>

          {/* Slider 2: Spot Instance Ratio */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-400" />
                Spot / Preemptible Instance Migration
              </label>
              <span className="font-mono text-amber-400 font-bold">{config.spotRatioPercent}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="80"
              value={config.spotRatioPercent}
              onChange={(e) => setConfig({ ...config, spotRatioPercent: Number(e.target.value) })}
              className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
            <p className="text-[11px] text-slate-400">
              Shifts fault-tolerant batch, CI/CD, and web worker pools to Spot instances (yielding ~65% discount).
            </p>
          </div>

          {/* Slider 3: Graviton / ARM Migration */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-cyan-400" />
                ARM / Graviton3 Architecture Conversion
              </label>
              <span className="font-mono text-cyan-400 font-bold">{config.gravitonMigrationPercent}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={config.gravitonMigrationPercent}
              onChange={(e) => setConfig({ ...config, gravitonMigrationPercent: Number(e.target.value) })}
              className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-cyan-500"
            />
            <p className="text-[11px] text-slate-400">
              Converts Linux x86 x86_64 nodes to AWS Graviton or GCP Tau T2A ARM instances (20% lower price + higher IPC).
            </p>
          </div>

          {/* Toggle 1: Auto-Shutdown Non-Prod */}
          <div className="flex items-center justify-between p-3.5 bg-slate-950 border border-slate-800 rounded-xl">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-purple-400" />
                Non-Prod Nightly & Weekend Schedule
              </div>
              <div className="text-[11px] text-slate-400">
                Automatically stops Dev & Staging VMs from 7 PM to 7 AM and all weekend long (~32% savings on non-prod).
              </div>
            </div>
            <input
              type="checkbox"
              checked={config.autoShutdownNonProd}
              onChange={(e) => setConfig({ ...config, autoShutdownNonProd: e.target.checked })}
              className="w-5 h-5 rounded border-slate-700 text-indigo-600 focus:ring-0 bg-slate-900 cursor-pointer"
            />
          </div>

          {/* Toggle 2: Purge Unattached Storage */}
          <div className="flex items-center justify-between p-3.5 bg-slate-950 border border-slate-800 rounded-xl">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <HardDrive className="w-4 h-4 text-orange-400" />
                Purge Orphaned Disks & Stale Snapshots
              </div>
              <div className="text-[11px] text-slate-400">
                Deletes all unattached EBS / Persistent Disk volumes older than 14 days (${unattachedDiskSpend.toFixed(0)}/mo waste).
              </div>
            </div>
            <input
              type="checkbox"
              checked={config.purgeUnattachedDisks}
              onChange={(e) => setConfig({ ...config, purgeUnattachedDisks: e.target.checked })}
              className="w-5 h-5 rounded border-slate-700 text-indigo-600 focus:ring-0 bg-slate-900 cursor-pointer"
            />
          </div>
        </div>

        {/* Results Visualizer Column */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 border-b border-slate-800 pb-3">
              Cost Impact Breakdown
            </h3>

            {/* Visual Bar Comparison */}
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                  <span>Current Baseline Spend</span>
                  <span className="font-bold text-white">${totalBaseSpend.toFixed(2)}/mo</span>
                </div>
                <div className="w-full bg-slate-950 h-4 rounded-full overflow-hidden p-0.5 border border-slate-800">
                  <div className="bg-slate-500 h-full rounded-full w-full" />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                  <span>Optimized Simulated Spend</span>
                  <span className="font-bold text-emerald-400">${simulatedMonthlySpend.toFixed(2)}/mo</span>
                </div>
                <div className="w-full bg-slate-950 h-4 rounded-full overflow-hidden p-0.5 border border-slate-800">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(10, (simulatedMonthlySpend / totalBaseSpend) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Detailed Savings Items */}
            <div className="space-y-2 pt-2 border-t border-slate-800 text-xs font-mono">
              <div className="flex justify-between text-slate-400">
                <span>RI / CUD Commitment:</span>
                <span className="text-indigo-400">-${riSavings.toFixed(2)}/mo</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Spot Migration:</span>
                <span className="text-amber-400">-${spotSavings.toFixed(2)}/mo</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Non-Prod Auto-Shutdown:</span>
                <span className="text-purple-400">-${shutdownSavings.toFixed(2)}/mo</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Orphan Disk Purge:</span>
                <span className="text-orange-400">-${diskSavings.toFixed(2)}/mo</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Graviton / ARM Conversion:</span>
                <span className="text-cyan-400">-${gravitonSavings.toFixed(2)}/mo</span>
              </div>

              <div className="flex justify-between pt-3 border-t border-slate-800 text-sm font-bold">
                <span className="text-slate-200">Total Monthly Opportunity:</span>
                <span className="text-emerald-400">-${totalSimulatedSavings.toFixed(2)}/mo</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

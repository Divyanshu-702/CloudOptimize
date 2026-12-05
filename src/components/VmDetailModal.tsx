import React, { useState } from 'react';
import {
  X,
  Cpu,
  HardDrive,
  Activity,
  DollarSign,
  Copy,
  Check,
  Sparkles,
  Terminal,
  ShieldAlert,
  ArrowRight,
  TrendingDown,
} from 'lucide-react';
import { VmInstance } from '../types/vm';

interface VmDetailModalProps {
  vm: VmInstance | null;
  onClose: () => void;
  onApplyRightsizing: (vmId: string) => void;
  onAskAi: (vm: VmInstance) => void;
}

export const VmDetailModal: React.FC<VmDetailModalProps> = ({
  vm,
  onClose,
  onApplyRightsizing,
  onAskAi,
}) => {
  if (!vm) return null;

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedCli, setCopiedCli] = useState(false);
  const rec = vm.recommendation;

  const copyToClipboard = (text: string, isCli: boolean) => {
    navigator.clipboard.writeText(text);
    if (isCli) {
      setCopiedCli(true);
      setTimeout(() => setCopiedCli(false), 2000);
    } else {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl text-slate-200">
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-800 flex items-start justify-between bg-slate-950/50 sticky top-0 z-10 backdrop-blur">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono font-bold px-2 py-0.5 bg-indigo-950 text-indigo-300 border border-indigo-800/80 rounded">
                {vm.provider}
              </span>
              <h2 className="text-lg font-bold text-white font-mono">{vm.name}</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
              <span>{vm.workloadType}</span>
              <span>·</span>
              <span>{vm.region} ({vm.zone})</span>
              <span>·</span>
              <span>Owner: {vm.tags.owner}</span>
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Spec Comparison Box */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Current Spec */}
            <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Current Configuration
              </div>
              <div className="text-xl font-mono font-bold text-white mb-2">
                {vm.instanceType}
              </div>
              <div className="space-y-1.5 text-xs text-slate-300 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500">vCPU & Memory:</span>
                  <span>{vm.vCpu} vCPU / {vm.ramGb} GB RAM</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Operating System:</span>
                  <span>{vm.os}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Monthly Compute Spend:</span>
                  <span className="font-bold text-white">${vm.monthlyCost.toFixed(2)}/mo</span>
                </div>
                {vm.unattachedDiskCost ? (
                  <div className="flex justify-between text-amber-400">
                    <span>Unattached Storage Waste:</span>
                    <span>+${vm.unattachedDiskCost.toFixed(2)}/mo ({vm.unattachedDiskGb}GB)</span>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Recommended Target Spec */}
            <div className="p-4 bg-indigo-950/40 border border-indigo-800/80 rounded-xl relative overflow-hidden">
              <div className="text-xs font-semibold text-indigo-300 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>Recommended Target Spec</span>
                <span className="text-[10px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded border border-emerald-800 font-mono">
                  {rec ? `${rec.conversionType}` : 'Optimal'}
                </span>
              </div>

              {rec ? (
                <>
                  <div className="text-xl font-mono font-bold text-white mb-2 flex items-center gap-2">
                    <span className="text-emerald-400">{rec.targetInstanceType}</span>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-300 font-mono">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Target vCPU & Memory:</span>
                      <span>{rec.targetVCpu} vCPU / {rec.targetRamGb} GB RAM</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Target Monthly Spend:</span>
                      <span className="font-bold text-emerald-400">${rec.targetMonthlyCost.toFixed(2)}/mo</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-indigo-900/80 text-sm">
                      <span className="text-slate-300">Net Savings:</span>
                      <span className="font-bold font-mono text-emerald-400">
                        -${rec.monthlySavings.toFixed(2)}/mo ({rec.savingsPercentage.toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-xs text-slate-400 py-4">
                  This instance is running at optimal workload sizing. No instance type changes needed at this time.
                </div>
              )}
            </div>
          </div>

          {/* Reasoning & Risk Assessment */}
          {rec && (
            <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-400" /> FinOps Optimization Rationale
                </h3>
                <span className={`text-[11px] font-mono px-2 py-0.5 rounded border font-semibold ${
                  rec.riskLevel === 'Low'
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                    : rec.riskLevel === 'Medium'
                    ? 'bg-amber-950 text-amber-300 border-amber-800'
                    : 'bg-rose-950 text-rose-300 border-rose-800'
                }`}>
                  Risk Level: {rec.riskLevel}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {rec.reasoning}
              </p>
            </div>
          )}

          {/* 24-Hour Telemetry Mini-Graph */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-indigo-400" /> 24-Hour Utilization Telemetry
            </h3>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
                <div>
                  <span className="text-slate-500 block">30d Avg CPU</span>
                  <span className="text-sm font-bold text-slate-100">{vm.avgCpu30d}%</span>
                </div>
                <div>
                  <span className="text-slate-500 block">30d Peak CPU</span>
                  <span className="text-sm font-bold text-slate-100">{vm.peakCpu30d}%</span>
                </div>
                <div>
                  <span className="text-slate-500 block">30d Avg Memory</span>
                  <span className="text-sm font-bold text-slate-100">{vm.avgMem30d}%</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Workload Type</span>
                  <span className="text-sm font-bold text-indigo-300">{vm.workloadType}</span>
                </div>
              </div>

              {/* Bar Chart Visualization */}
              <div className="h-28 flex items-end gap-1 pt-4 border-t border-slate-800">
                {vm.telemetryHistory.map((pt, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
                    {/* Tooltip */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full mb-1 bg-slate-900 border border-slate-700 text-[10px] text-slate-200 px-2 py-1 rounded shadow-lg pointer-events-none z-20 whitespace-nowrap font-mono">
                      {pt.timestamp}: {pt.cpuPercent}% CPU / {pt.memoryPercent}% RAM
                    </div>

                    <div className="w-full bg-slate-900 h-20 rounded-t overflow-hidden flex flex-col justify-end">
                      <div
                        className={`w-full transition-all ${
                          pt.cpuPercent > 80 ? 'bg-rose-500' : pt.cpuPercent < 15 ? 'bg-amber-500' : 'bg-indigo-500'
                        }`}
                        style={{ height: `${pt.cpuPercent}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-slate-600 font-mono hidden sm:inline">
                      {idx % 4 === 0 ? pt.timestamp : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Infrastructure Code Snippet */}
          {rec && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Terminal className="w-4 h-4 text-emerald-400" /> Infrastructure as Code (Terraform)
                </h3>
                <button
                  onClick={() => copyToClipboard(rec.terraformCode, false)}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 rounded font-mono flex items-center gap-1 transition-colors"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Copied' : 'Copy Terraform'}</span>
                </button>
              </div>

              <pre className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-emerald-400 overflow-x-auto">
                <code>{rec.terraformCode}</code>
              </pre>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-500 font-mono">Cloud CLI Execution Command:</span>
                <button
                  onClick={() => copyToClipboard(rec.cliCommand, true)}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 rounded font-mono flex items-center gap-1 transition-colors"
                >
                  {copiedCli ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCli ? 'Copied' : 'Copy CLI'}</span>
                </button>
              </div>
              <pre className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-indigo-300 overflow-x-auto">
                <code>{rec.cliCommand}</code>
              </pre>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="p-6 border-t border-slate-800 bg-slate-950/80 flex flex-col sm:flex-row items-center justify-between gap-3 sticky bottom-0 z-10 backdrop-blur">
          <button
            onClick={() => {
              onClose();
              onAskAi(vm);
            }}
            className="w-full sm:w-auto px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-2 border border-slate-700"
          >
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span>Consult AI Copilot regarding this VM</span>
          </button>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg text-xs font-medium transition-colors border border-slate-800"
            >
              Close
            </button>

            {rec && rec.monthlySavings !== 0 && !vm.isApplied && (
              <button
                onClick={() => {
                  onApplyRightsizing(vm.id);
                  onClose();
                }}
                className="flex-1 sm:flex-initial px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Apply Rightsizing Plan</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

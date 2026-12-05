import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  AlertTriangle,
  Bell,
  X,
  Check,
  Zap,
  TrendingUp,
  ShieldAlert,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useBudget } from '../hooks/useBudget';
import { useApp } from '../context/AppContext';

interface BudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BudgetModal: React.FC<BudgetModalProps> = ({ isOpen, onClose }) => {
  const { metrics, config, updateBudget, checkBudgetAlerts, loading } = useBudget();
  const { showToast } = useApp();

  const [monthlyThreshold, setMonthlyThreshold] = useState<number>(50000);
  const [warningPercent, setWarningPercent] = useState<number>(80);
  const [criticalPercent, setCriticalPercent] = useState<number>(95);
  const [isEvaluating, setIsEvaluating] = useState(false);

  useEffect(() => {
    if (metrics && config) {
      setMonthlyThreshold(metrics.monthlyThreshold || 50000);
      setWarningPercent(config.warningThresholdPercent || 80);
      setCriticalPercent(config.criticalThresholdPercent || 95);
    }
  }, [metrics, config]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (monthlyThreshold <= 0) {
      showToast('Budget limit must be greater than zero', 'warning');
      return;
    }

    const success = await updateBudget({
      monthlyThreshold,
      warningThresholdPercent: warningPercent,
      criticalThresholdPercent: criticalPercent,
    });

    if (success) {
      showToast('Budget spending limits and alert thresholds saved!', 'success');
      onClose();
    }
  };

  const handleTestAlertCheck = async () => {
    setIsEvaluating(true);
    const res = await checkBudgetAlerts();
    setIsEvaluating(false);

    if (res) {
      if (res.notified) {
        showToast(`Budget Alert Dispatched: ${res.status} notification sent to Notification Center`, 'warning');
      } else {
        showToast(`Budget Evaluation Complete: Current spending (${res.spent ? Math.round((res.spent/res.threshold)*100) : 0}%) is within normal parameters`, 'success');
      }
    }
  };

  const currentSpend = metrics?.totalMonthlySpend || 0;
  const usedPercent = monthlyThreshold > 0 ? Math.round((currentSpend / monthlyThreshold) * 100 * 10) / 10 : 0;

  const getStatusColor = () => {
    if (usedPercent >= 100) return 'text-rose-500 bg-rose-950/60 border-rose-800';
    if (usedPercent >= criticalPercent) return 'text-rose-400 bg-rose-950/40 border-rose-800/80';
    if (usedPercent >= warningPercent) return 'text-amber-400 bg-amber-950/40 border-amber-800/80';
    return 'text-emerald-400 bg-emerald-950/40 border-emerald-800/80';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto font-sans">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl space-y-6 p-6 relative max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white font-mono tracking-tight">
                  Budget Thresholds & Proactive Alerts
                </h2>
                <span className="px-2.5 py-0.5 bg-blue-950 text-blue-400 border border-blue-800 rounded-full text-[10px] font-mono font-bold flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3" /> Cost Control Engine
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Set monthly spending caps and configure proactive in-app alert thresholds when usage approaches capacity.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Spending Progress Preview */}
        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3 font-mono">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 uppercase font-bold flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-blue-400" /> Current Month Spending Pace
            </span>
            <span className={`px-2.5 py-0.5 rounded text-[11px] font-bold border ${getStatusColor()}`}>
              {usedPercent}% Used ({usedPercent >= 100 ? 'CAP EXCEEDED' : usedPercent >= warningPercent ? 'WARNING' : 'HEALTHY'})
            </span>
          </div>

          {/* Progress Bar Container */}
          <div className="space-y-1">
            <div className="relative w-full h-3 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  usedPercent >= 100
                    ? 'bg-rose-500'
                    : usedPercent >= criticalPercent
                    ? 'bg-rose-400'
                    : usedPercent >= warningPercent
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
                }`}
                style={{ width: `${Math.min(100, usedPercent)}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 pt-1">
              <span>₹0</span>
              <span className="text-amber-400">Warning ({warningPercent}% = ₹{Math.round((monthlyThreshold * warningPercent) / 100).toLocaleString()})</span>
              <span className="text-rose-400">Critical ({criticalPercent}% = ₹{Math.round((monthlyThreshold * criticalPercent) / 100).toLocaleString()})</span>
              <span className="text-white font-bold">Cap: ₹{monthlyThreshold.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-slate-900 text-xs">
            <span className="text-slate-400">Total Run-Rate Spend:</span>
            <span className="text-white font-bold">
              ₹{currentSpend.toLocaleString()} / ₹{monthlyThreshold.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Form Settings */}
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-300 font-bold flex items-center justify-between">
              <span>Monthly Spending Threshold (₹ INR)</span>
              <span className="text-[10px] text-slate-500 font-normal">Cap limit for all multi-cloud VMs</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono font-bold">₹</span>
              <input
                type="number"
                value={monthlyThreshold}
                onChange={(e) => setMonthlyThreshold(Number(e.target.value))}
                min={1000}
                step={1000}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-4 py-2.5 text-xs text-white font-mono focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Warning Threshold % */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-amber-400 font-bold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Warning Alert Threshold (%)
              </label>
              <select
                value={warningPercent}
                onChange={(e) => setWarningPercent(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono focus:border-amber-500 focus:outline-none"
              >
                <option value={50}>50% of monthly cap</option>
                <option value={70}>70% of monthly cap</option>
                <option value={80}>80% of monthly cap (Recommended)</option>
                <option value={85}>85% of monthly cap</option>
                <option value={90}>90% of monthly cap</option>
              </select>
            </div>

            {/* Critical Threshold % */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-rose-400 font-bold flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" /> Critical Alert Threshold (%)
              </label>
              <select
                value={criticalPercent}
                onChange={(e) => setCriticalPercent(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono focus:border-rose-500 focus:outline-none"
              >
                <option value={85}>85% of monthly cap</option>
                <option value={90}>90% of monthly cap</option>
                <option value={95}>95% of monthly cap (Recommended)</option>
                <option value={98}>98% of monthly cap</option>
              </select>
            </div>
          </div>

          {/* Alert Notification Behavior Info Box */}
          <div className="p-3 bg-blue-950/30 border border-blue-800/40 rounded-xl flex items-start gap-3 text-xs text-slate-300">
            <Bell className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5 font-sans">
              <div className="font-bold text-white font-mono text-[11px]">Proactive In-App Notifications</div>
              <p className="text-slate-400 text-[11px]">
                When cloud spend reaches the warning or critical threshold, an automated <span className="text-amber-300 font-mono">COST_ALERT</span> notification is created in the in-app Notification Center with actionable optimization steps.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={handleTestAlertCheck}
              disabled={isEvaluating}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-mono text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-blue-400 ${isEvaluating ? 'animate-spin' : ''}`} />
              Evaluate & Test Alert
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-bold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-bold rounded-xl transition-all shadow-md flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" /> Save Budget Config
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

import React from 'react';
import { X, Zap, ArrowRight, ShieldCheck } from 'lucide-react';
import { OptimizationRecommendation } from '../types';

interface OptimizationModalProps {
  optimization: OptimizationRecommendation | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (optId: string) => void;
}

export const OptimizationModal: React.FC<OptimizationModalProps> = ({
  optimization,
  isOpen,
  onClose,
  onConfirm,
}) => {
  if (!isOpen || !optimization) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden text-slate-200">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-amber-950 text-amber-400 border border-amber-800 rounded-lg">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white font-mono">Apply Optimization?</h3>
              <p className="text-[11px] text-slate-400">Modify instance sizing & resource allocation</p>
            </div>
          </div>

          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-300">
            You are about to apply optimization plan to{' '}
            <strong className="text-white font-mono">{optimization.vmName}</strong>.
          </p>

          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs font-mono">
            <div className="text-[10px] text-slate-500 uppercase font-bold">Current Configuration</div>
            <div className="text-slate-300 font-medium">{optimization.currentConfig}</div>
            <div className="text-slate-400 font-bold">₹{(optimization.currentCostMonthly || 0).toLocaleString()}/month</div>
          </div>

          <div className="flex justify-center text-slate-500">
            <ArrowRight className="w-4 h-4 rotate-90 sm:rotate-0 text-blue-400" />
          </div>

          <div className="p-3.5 bg-blue-950/30 border border-blue-800/80 rounded-xl space-y-2 text-xs font-mono">
            <div className="text-[10px] text-blue-400 uppercase font-bold">Recommended Configuration</div>
            <div className="text-white font-semibold">{optimization.recommendedConfig}</div>
            <div className="text-emerald-400 font-bold">₹{(optimization.recommendedCostMonthly || 0).toLocaleString()}/month</div>
          </div>

          <div className="p-3.5 bg-emerald-950/40 border border-emerald-800/80 rounded-xl text-xs font-mono text-center">
            <span className="text-slate-300 block text-[11px]">Estimated Monthly Saving</span>
            <span className="text-xl font-bold text-emerald-300">
              ₹{(optimization.potentialSavingsMonthly || 0).toLocaleString()}
              <span className="text-xs font-normal text-emerald-400">/mo</span>
            </span>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">{optimization.reason}</p>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onConfirm(optimization.id);
              onClose();
            }}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold transition-colors shadow-sm flex items-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Confirm Optimization</span>
          </button>
        </div>
      </div>
    </div>
  );
};

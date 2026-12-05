import React, { useState, useEffect } from 'react';
import {
  Mail,
  AlertTriangle,
  Save,
  Check,
  CheckCircle2,
  RefreshCw,
  Send,
  RotateCcw,
  X,
} from 'lucide-react';
import { useBudget, EmailAlertLog } from '../hooks';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';

export const AlertsConfiguration: React.FC = () => {
  const { user } = useAuth();
  const { showToast, vms } = useApp();
  const {
    metrics,
    config,
    updateBudget,
    checkBudgetAlerts,
    sendTestEmail,
  } = useBudget();

  const [monthlyLimit, setMonthlyLimit] = useState<number>(50000);
  const [warningThreshold, setWarningThreshold] = useState<number>(80);
  const [criticalThreshold, setCriticalThreshold] = useState<number>(95);
  const [perVmThreshold, setPerVmThreshold] = useState<number>(10000);
  const [notifyEmail, setNotifyEmail] = useState<boolean>(true);
  const [alertEmail, setAlertEmail] = useState<string>('');
  const [emailFrequency, setEmailFrequency] = useState<'IMMEDIATE' | 'DAILY_DIGEST'>('IMMEDIATE');

  const [isSaving, setIsSaving] = useState(false);
  const [isCheckingAlerts, setIsCheckingAlerts] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testEmailResult, setTestEmailResult] = useState<any | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  useEffect(() => {
    if (config) {
      setMonthlyLimit(config.monthlyThreshold || 50000);
      setWarningThreshold(config.warningThresholdPercent || 80);
      setCriticalThreshold(config.criticalThresholdPercent || 95);
      setPerVmThreshold(config.perVmThreshold || 10000);
      setNotifyEmail(config.notifyEmail !== false);
      setAlertEmail(config.alertEmail || user?.email || 'admin@optisched.internal');
      setEmailFrequency(config.emailFrequency || 'IMMEDIATE');
    } else if (user?.email && !alertEmail) {
      setAlertEmail(user.email);
    }
  }, [config, user]);

  const warningAmount = Math.round((monthlyLimit * warningThreshold) / 100);
  const criticalAmount = Math.round((monthlyLimit * criticalThreshold) / 100);
  const currentSpend = metrics?.totalMonthlySpend || 0;
  const usedPercent = monthlyLimit > 0 ? Math.round((currentSpend / monthlyLimit) * 100 * 10) / 10 : 0;
  const remainingBudget = Math.max(0, monthlyLimit - currentSpend);
  const highSpendingVMs = (vms || []).filter((vm) => (vm.monthlyCost || 0) >= perVmThreshold);

  let statusColor = 'text-emerald-400';
  let statusText = 'Within limits';
  if (usedPercent >= 100) {
    statusColor = 'text-rose-400';
    statusText = 'Budget cap exceeded';
  } else if (usedPercent >= criticalThreshold) {
    statusColor = 'text-rose-400';
    statusText = 'Critical threshold reached';
  } else if (usedPercent >= warningThreshold) {
    statusColor = 'text-amber-400';
    statusText = 'Warning threshold reached';
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (warningThreshold >= criticalThreshold) {
      showToast('Warning threshold (%) must be lower than critical threshold (%)', 'error');
      return;
    }

    setIsSaving(true);
    const success = await updateBudget({
      monthlyThreshold: monthlyLimit,
      warningThresholdPercent: warningThreshold,
      criticalThresholdPercent: criticalThreshold,
      perVmThreshold,
      notifyEmail,
      alertEmail,
      emailFrequency,
    });
    setIsSaving(false);

    if (success) {
      showToast('Alert thresholds and email preferences saved.', 'success');
    } else {
      showToast('Failed to save alert settings.', 'error');
    }
  };

  const handleRunAlertCheck = async () => {
    setIsCheckingAlerts(true);
    const result = await checkBudgetAlerts();
    setIsCheckingAlerts(false);

    if (result?.notified) {
      showToast(
        `Alert triggered: ${result.status} (${result.usedPercent}% of cap). Notification dispatched.`,
        'warning'
      );
    } else {
      showToast('Threshold check complete: spending is within configured limits.', 'success');
    }
  };

  const handleSendTestEmail = async () => {
    if (!alertEmail) {
      showToast('Enter an alert recipient email address first.', 'error');
      return;
    }

    setIsSendingTest(true);
    const result = await sendTestEmail(alertEmail);
    setIsSendingTest(false);

    if (result) {
      setTestEmailResult(result);
      setShowReceiptModal(true);
      showToast(`Test alert dispatched to ${result.recipient}.`, 'success');
    } else {
      showToast('Failed to dispatch test email.', 'error');
    }
  };

  const handleResetDefaults = () => {
    setMonthlyLimit(50000);
    setWarningThreshold(80);
    setCriticalThreshold(95);
    setPerVmThreshold(10000);
    setNotifyEmail(true);
    setEmailFrequency('IMMEDIATE');
    if (user?.email) setAlertEmail(user.email);
    showToast('Reset form to defaults. Click Save to apply.', 'info');
  };

  const recentLogs: EmailAlertLog[] = config?.recentAlertLogs || [];

  return (
    <div className="space-y-6">
      {/* Spend Meter */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              VM Spending Limits & Email Alerts
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Set monthly caps and per-node spending thresholds with automated email dispatch.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRunAlertCheck}
              disabled={isCheckingAlerts}
              className="px-3 py-1.5 bg-slate-950 hover:bg-slate-800 text-slate-200 text-xs font-medium rounded-md border border-slate-800 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-400 ${isCheckingAlerts ? 'animate-spin' : ''}`} />
              <span>{isCheckingAlerts ? 'Checking...' : 'Run Check'}</span>
            </button>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="p-1.5 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-md border border-slate-800 transition-colors"
              title="Reset to defaults"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
            <div className="flex items-baseline gap-2">
              <span className="text-slate-400">Current Run-Rate</span>
              <span className="text-white font-mono font-semibold text-base tabular-nums">
                ₹{currentSpend.toLocaleString()}
              </span>
              <span className="text-slate-500 font-mono tabular-nums">
                / ₹{monthlyLimit.toLocaleString()} cap
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`font-medium ${statusColor}`}>{statusText}</span>
              <span className="text-slate-600">&middot;</span>
              <span className="text-slate-300 font-mono tabular-nums">{usedPercent}% used</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="relative w-full h-2.5 bg-slate-950 border border-slate-800 rounded-xs overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  usedPercent >= criticalThreshold
                    ? 'bg-rose-500'
                    : usedPercent >= warningThreshold
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, usedPercent)}%` }}
              />
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-amber-300"
                style={{ left: `${warningThreshold}%` }}
                title={`Warning: ${warningThreshold}%`}
              />
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-rose-400"
                style={{ left: `${criticalThreshold}%` }}
                title={`Critical: ${criticalThreshold}%`}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
              <span>₹0</span>
              <span className="text-amber-400">
                Warn {warningThreshold}% (₹{warningAmount.toLocaleString()})
              </span>
              <span className="text-rose-400">
                Crit {criticalThreshold}% (₹{criticalAmount.toLocaleString()})
              </span>
              <span>₹{monthlyLimit.toLocaleString()}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-slate-500 block text-[11px]">Remaining Buffer</span>
              <span className="text-white font-mono font-medium tabular-nums">
                ₹{remainingBudget.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">To Warning</span>
              <span className="text-amber-400 font-mono font-medium tabular-nums">
                {currentSpend < warningAmount
                  ? `₹${(warningAmount - currentSpend).toLocaleString()}`
                  : 'Triggered'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">To Critical</span>
              <span className="text-rose-400 font-mono font-medium tabular-nums">
                {currentSpend < criticalAmount
                  ? `₹${(criticalAmount - currentSpend).toLocaleString()}`
                  : 'Triggered'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">Monitored Nodes</span>
              <span className="text-white font-mono font-medium tabular-nums">
                {(vms || []).length} instances
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Configuration Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Thresholds */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-4 text-xs">
            <div className="border-b border-slate-800 pb-2.5">
              <h3 className="text-sm font-semibold text-white">Spending Thresholds</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Configure fleet-wide and single-instance spending limits.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block font-medium text-slate-300">
                Monthly Fleet Spending Cap (₹ INR)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono">
                  ₹
                </span>
                <input
                  type="number"
                  value={monthlyLimit}
                  onChange={(e) => setMonthlyLimit(Math.max(1000, Number(e.target.value)))}
                  step={1000}
                  min={1000}
                  className="w-full bg-slate-950 border border-slate-800 rounded-md pl-7 pr-3 py-2 text-white font-mono tabular-nums focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {[30000, 50000, 75000, 100000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMonthlyLimit(preset)}
                    className={`px-2 py-0.5 rounded border text-[11px] font-mono tabular-nums transition-colors ${
                      monthlyLimit === preset
                        ? 'bg-slate-800 text-white border-slate-600'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    ₹{preset.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <label className="text-amber-400 font-medium">Warning Threshold</label>
                <span className="font-mono tabular-nums text-white font-medium">
                  {warningThreshold}% (₹{warningAmount.toLocaleString()})
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={90}
                value={warningThreshold}
                onChange={(e) => setWarningThreshold(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <label className="text-rose-400 font-medium">Critical Threshold</label>
                <span className="font-mono tabular-nums text-white font-medium">
                  {criticalThreshold}% (₹{criticalAmount.toLocaleString()})
                </span>
              </div>
              <input
                type="range"
                min={Math.max(55, warningThreshold + 1)}
                max={99}
                value={criticalThreshold}
                onChange={(e) => setCriticalThreshold(Number(e.target.value))}
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <label className="text-slate-300 font-medium">Single-VM Monthly Cap</label>
                <span
                  className={`font-mono tabular-nums text-[11px] ${
                    highSpendingVMs.length > 0 ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                >
                  {highSpendingVMs.length} exceeding
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono">
                  ₹
                </span>
                <input
                  type="number"
                  value={perVmThreshold}
                  onChange={(e) => setPerVmThreshold(Math.max(500, Number(e.target.value)))}
                  step={500}
                  className="w-full bg-slate-950 border border-slate-800 rounded-md pl-7 pr-3 py-2 text-white font-mono tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Email Delivery */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-4 text-xs">
            <div className="border-b border-slate-800 pb-2.5">
              <h3 className="text-sm font-semibold text-white">Email Notification Routing</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Configure alert recipients and dispatch cadence.
              </p>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-800">
              <div>
                <span className="font-medium text-white block">Enable Email Notifications</span>
                <span className="text-[11px] text-slate-400">
                  Dispatch alerts automatically when thresholds are crossed.
                </span>
              </div>
              <input
                type="checkbox"
                checked={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.checked)}
                className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-slate-300 font-medium">Recipient Email</label>
                {user?.email && (
                  <button
                    type="button"
                    onClick={() => setAlertEmail(user.email)}
                    className="text-[11px] text-blue-400 hover:underline"
                  >
                    Use {user.email}
                  </button>
                )}
              </div>
              <input
                type="email"
                value={alertEmail}
                onChange={(e) => setAlertEmail(e.target.value)}
                placeholder="ops-alerts@company.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-white font-mono focus:border-blue-500 focus:outline-none"
                required={notifyEmail}
              />
            </div>

            <div className="space-y-2">
              <label className="text-slate-300 font-medium block">Delivery Cadence</label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setEmailFrequency('IMMEDIATE')}
                  className={`p-3 rounded-md border text-left transition-colors ${
                    emailFrequency === 'IMMEDIATE'
                      ? 'bg-slate-800/60 border-blue-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between font-medium">
                    <span>Immediate</span>
                    {emailFrequency === 'IMMEDIATE' && <Check className="w-3.5 h-3.5 text-blue-400" />}
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    Send immediately on breach.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setEmailFrequency('DAILY_DIGEST')}
                  className={`p-3 rounded-md border text-left transition-colors ${
                    emailFrequency === 'DAILY_DIGEST'
                      ? 'bg-slate-800/60 border-blue-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between font-medium">
                    <span>Daily Digest</span>
                    {emailFrequency === 'DAILY_DIGEST' && <Check className="w-3.5 h-3.5 text-blue-400" />}
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    Consolidated morning summary.
                  </span>
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
              <div>
                <span className="font-medium text-white block">Verify Delivery Route</span>
                <span className="text-[11px] text-slate-400">
                  Send a simulated threshold notice to preview formatting.
                </span>
              </div>
              <button
                type="button"
                onClick={handleSendTestEmail}
                disabled={isSendingTest || !alertEmail}
                className="px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 font-medium text-xs rounded-md transition-colors inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5 text-slate-400" />
                <span>{isSendingTest ? 'Sending...' : 'Send Test'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded-md transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Save Alert Configuration</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Dispatch Log */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Alert Dispatch Log</h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {recentLogs.length} events
          </span>
        </div>

        {recentLogs.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <CheckCircle2 className="w-6 h-6 text-slate-600 mx-auto" />
            <p className="text-xs text-slate-300 font-medium">No triggered spending alerts</p>
            <p className="text-[11px] text-slate-500">
              Threshold dispatches will appear here when spending approaches configured limits.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 text-[11px]">
                  <th className="py-2.5 px-4 font-medium">Timestamp</th>
                  <th className="py-2.5 px-3 font-medium">Trigger</th>
                  <th className="py-2.5 px-3 font-medium">Subject</th>
                  <th className="py-2.5 px-3 font-medium">Recipient</th>
                  <th className="py-2.5 px-4 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {recentLogs.map((log) => {
                  let triggerColor = 'text-amber-400';
                  if (log.triggeredBy === 'CRITICAL_THRESHOLD' || log.triggeredBy === 'EXCEEDED') {
                    triggerColor = 'text-rose-400';
                  } else if (log.triggeredBy === 'TEST_ALERT') {
                    triggerColor = 'text-blue-400';
                  }

                  return (
                    <tr key={log.id} className="hover:bg-slate-800/30">
                      <td className="py-2.5 px-4 whitespace-nowrap text-slate-400 font-mono tabular-nums text-[11px]">
                        {new Date(log.timestamp).toLocaleDateString()}{' '}
                        {new Date(log.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className={`py-2.5 px-3 whitespace-nowrap font-medium ${triggerColor}`}>
                        {log.triggeredBy.replace('_', ' ')}
                      </td>
                      <td className="py-2.5 px-3 max-w-md">
                        <div className="font-medium text-white truncate">{log.subject}</div>
                        <div className="text-[11px] text-slate-400 truncate">{log.bodyPreview}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-300 whitespace-nowrap">
                        {log.recipient}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap font-medium text-emerald-400">
                        {log.status}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Receipt Preview Modal */}
      {showReceiptModal && testEmailResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg w-full max-w-lg shadow-xl space-y-4 p-5 text-xs text-slate-200">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-semibold text-white">Test Alert Dispatched</h3>
                  <p className="text-[11px] text-slate-400">
                    Delivered to {testEmailResult.recipient}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-md space-y-3 text-[11px]">
              <div className="border-b border-slate-800 pb-2 space-y-1 font-mono">
                <div className="flex justify-between text-slate-400">
                  <span>To</span>
                  <span className="text-white">{testEmailResult.recipient}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>From</span>
                  <span className="text-slate-300">alerts@optisched.internal</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Subject</span>
                  <span className="text-amber-400">{testEmailResult.subject}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-white flex items-center gap-1.5 text-xs">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  Spending Threshold Notice
                </div>
                <p className="text-slate-300 leading-relaxed">{testEmailResult.bodyPreview}</p>
                <div className="pt-2 border-t border-slate-800 flex justify-between font-mono text-slate-400">
                  <span>DELIVERED</span>
                  <span>{new Date(testEmailResult.sentAt).toLocaleTimeString()}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium rounded-md"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

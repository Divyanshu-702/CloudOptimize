import React, { useState } from 'react';
import {
  Clock,
  Zap,
  Calendar,
  X,
  Plus,
  Play,
  Pause,
  Trash2,
  Check,
  TrendingDown,
  Moon,
  Sun,
  AlertCircle,
  RefreshCw,
  Server,
} from 'lucide-react';
import { useResourceScheduler } from '../hooks/useResourceScheduler';
import { useApp } from '../context/AppContext';

interface ResourceSchedulerModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedVmId?: string;
}

export const ResourceSchedulerModal: React.FC<ResourceSchedulerModalProps> = ({
  isOpen,
  onClose,
  preselectedVmId,
}) => {
  const { vms, showToast } = useApp();
  const {
    schedules,
    summary,
    loading,
    createSchedule,
    toggleScheduleStatus,
    deleteSchedule,
    evaluateSchedules,
  } = useResourceScheduler();

  const [isAddingNew, setIsAddingNew] = useState(false);
  const [selectedVmId, setSelectedVmId] = useState(preselectedVmId || (vms[0]?.id || ''));
  const [scheduleName, setScheduleName] = useState('');
  const [scheduleType, setScheduleType] = useState<
    'NIGHTLY_SHUTDOWN' | 'WEEKEND_OFF' | 'BUSINESS_HOURS_ONLY' | 'CUSTOM'
  >('NIGHTLY_SHUTDOWN');
  const [stopTime, setStopTime] = useState('19:00');
  const [startTime, setStartTime] = useState('07:00');
  const [daysOfWeek, setDaysOfWeek] = useState('MON,TUE,WED,THU,FRI');
  const [isEvaluating, setIsEvaluating] = useState(false);

  if (!isOpen) return null;

  const targetVm = vms.find((v) => v.id === selectedVmId) || vms[0];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVmId) {
      showToast('Please select a virtual machine', 'warning');
      return;
    }

    const ok = await createSchedule({
      vmId: selectedVmId,
      name: scheduleName || `${targetVm?.name || 'VM'} - ${scheduleType.replace(/_/g, ' ')}`,
      scheduleType,
      stopTime,
      startTime,
      daysOfWeek,
    });

    if (ok) {
      showToast('Automated schedule created successfully', 'success');
      setIsAddingNew(false);
      setScheduleName('');
    }
  };

  const handleEvaluateNow = async () => {
    setIsEvaluating(true);
    const res = await evaluateSchedules();
    setIsEvaluating(false);
    if (res) {
      const actions = res.actionsTaken || [];
      if (actions.length > 0) {
        showToast(
          `Schedule Engine evaluated: ${actions.length} automated power actions executed`,
          'success'
        );
      } else {
        showToast('Schedule Engine evaluated: All VMs are currently in target states', 'info');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-lg w-full max-w-4xl shadow-2xl space-y-6 p-6 relative max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-white tracking-tight">
                OptiSched-X – Automated Off-Hours Scheduling
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Schedule non-production virtual machines to power down outside business hours.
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

        {/* Top Summary Stats Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between font-mono">
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Active Schedules</div>
              <div className="text-xl font-bold text-white mt-0.5">
                {summary?.activeSchedulesCount || 0} / {summary?.totalSchedules || 0}
              </div>
            </div>
            <Clock className="w-5 h-5 text-blue-400" />
          </div>

          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between font-mono">
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Projected Monthly Savings</div>
              <div className="text-xl font-bold text-emerald-400 mt-0.5">
                ₹{(summary?.totalProjectedMonthlySavings || 0).toLocaleString()}
                <span className="text-xs text-slate-500 font-normal">/mo</span>
              </div>
            </div>
            <TrendingDown className="w-5 h-5 text-emerald-400" />
          </div>

          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between font-mono">
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Engine Status</div>
              <div className="text-xs font-medium text-emerald-400 mt-1 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                Active Scheduler
              </div>
            </div>
            <button
              onClick={handleEvaluateNow}
              disabled={isEvaluating}
              className="p-2 bg-blue-600/20 text-blue-400 border border-blue-500/30 hover:bg-blue-600 hover:text-white rounded-lg transition-colors text-xs font-mono font-bold flex items-center gap-1 shrink-0"
              title="Trigger schedule evaluation immediately"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isEvaluating ? 'animate-spin' : ''}`} />
              Run Now
            </button>
          </div>
        </div>

        {/* Schedule List or Add Form */}
        {!isAddingNew ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-white font-mono uppercase tracking-wider flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                Configured Resource Schedules ({schedules.length})
              </h3>
              <button
                onClick={() => setIsAddingNew(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold rounded-xl transition-all shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" /> Add Schedule
              </button>
            </div>

            {schedules.length === 0 ? (
              <div className="p-8 text-center bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
                <Clock className="w-10 h-10 text-slate-600 mx-auto" />
                <div className="text-sm font-bold text-white font-mono">No Active Resource Schedules</div>
                <p className="text-xs text-slate-400 max-w-md mx-auto font-sans">
                  Configure automated off-hour shutdowns for staging, QA, and dev virtual machines to save up to 65% on monthly cloud bills.
                </p>
                <button
                  onClick={() => setIsAddingNew(true)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Create First Schedule
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {schedules.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:border-slate-700 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white font-mono text-sm">{item.name}</span>
                        <span className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded border ${
                          item.status === 'ACTIVE'
                            ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}>
                          {item.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 font-mono flex flex-wrap items-center gap-3">
                        <span className="flex items-center gap-1 text-slate-300">
                          <Server className="w-3.5 h-3.5 text-blue-400" /> {item.vmName}
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="flex items-center gap-1 text-amber-400">
                          <Moon className="w-3.5 h-3.5" /> Stop: {item.stopTime}
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="flex items-center gap-1 text-cyan-400">
                          <Sun className="w-3.5 h-3.5" /> Start: {item.startTime}
                        </span>
                        <span className="text-slate-600">•</span>
                        <span>{item.daysOfWeek}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-slate-900 pt-2 md:pt-0">
                      <div className="text-right font-mono">
                        <div className="text-[10px] text-slate-400">Est. Savings</div>
                        <div className="text-xs font-bold text-emerald-400">
                          +₹{item.estimatedMonthlySavings.toLocaleString()}/mo
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleScheduleStatus(item.id, item.status)}
                          className={`p-1.5 rounded-lg border font-mono text-xs font-bold transition-colors ${
                            item.status === 'ACTIVE'
                              ? 'bg-amber-950/60 border-amber-800 text-amber-400 hover:bg-amber-900/80'
                              : 'bg-emerald-950/60 border-emerald-800 text-emerald-400 hover:bg-emerald-900/80'
                          }`}
                          title={item.status === 'ACTIVE' ? 'Pause Schedule' : 'Activate Schedule'}
                        >
                          {item.status === 'ACTIVE' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        </button>

                        <button
                          onClick={() => deleteSchedule(item.id)}
                          className="p-1.5 bg-red-950/40 border border-red-800/60 text-red-400 hover:bg-red-900/80 rounded-lg transition-colors"
                          title="Delete Schedule"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Add New Schedule Form */
          <form onSubmit={handleCreate} className="space-y-5 bg-slate-950 border border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-xs font-bold text-white font-mono uppercase tracking-wider flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-400" />
                Configure New Resource Schedule
              </h3>
              <button
                type="button"
                onClick={() => setIsAddingNew(false)}
                className="text-xs text-slate-400 hover:text-white font-mono"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Target VM Selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-300 font-bold">Target Virtual Machine</label>
                <select
                  value={selectedVmId}
                  onChange={(e) => setSelectedVmId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono focus:border-blue-500 focus:outline-none"
                >
                  {vms.map((vm) => (
                    <option key={vm.id} value={vm.id}>
                      {vm.name} ({vm.provider} - ₹{vm.hourlyCost}/hr)
                    </option>
                  ))}
                </select>
              </div>

              {/* Schedule Type Preset */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-300 font-bold">Schedule Rule Preset</label>
                <select
                  value={scheduleType}
                  onChange={(e: any) => {
                    const val = e.target.value;
                    setScheduleType(val);
                    if (val === 'NIGHTLY_SHUTDOWN') {
                      setStopTime('19:00');
                      setStartTime('07:00');
                      setDaysOfWeek('MON,TUE,WED,THU,FRI');
                    } else if (val === 'WEEKEND_OFF') {
                      setStopTime('18:00');
                      setStartTime('08:00');
                      setDaysOfWeek('SAT,SUN');
                    } else if (val === 'BUSINESS_HOURS_ONLY') {
                      setStopTime('18:00');
                      setStartTime('08:00');
                      setDaysOfWeek('MON,TUE,WED,THU,FRI');
                    }
                  }}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono focus:border-blue-500 focus:outline-none"
                >
                  <option value="NIGHTLY_SHUTDOWN">Nightly Off-Hours (19:00 - 07:00, Mon-Fri + Weekends)</option>
                  <option value="WEEKEND_OFF">Weekend Pause (Sat 00:00 - Sun 23:59)</option>
                  <option value="BUSINESS_HOURS_ONLY">Business Hours Only (08:00 - 18:00, Mon-Fri)</option>
                  <option value="CUSTOM">Custom Schedule</option>
                </select>
              </div>

              {/* Stop Time */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-300 font-bold flex items-center gap-1">
                  <Moon className="w-3.5 h-3.5 text-amber-400" /> Daily Stop Time (24h)
                </label>
                <input
                  type="text"
                  value={stopTime}
                  onChange={(e) => setStopTime(e.target.value)}
                  placeholder="19:00"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Start Time */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-300 font-bold flex items-center gap-1">
                  <Sun className="w-3.5 h-3.5 text-cyan-400" /> Daily Start Time (24h)
                </label>
                <input
                  type="text"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  placeholder="07:00"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="p-3 bg-emerald-950/30 border border-emerald-800/60 rounded-md flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium">
                Projected Monthly Savings
              </span>
              <span className="text-emerald-400 font-mono tabular-nums font-semibold text-sm">
                +₹{Math.round((targetVm?.hourlyCost || 8.5) * 472).toLocaleString()}/mo (~65%)
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => setIsAddingNew(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-bold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-bold rounded-xl transition-all shadow-md flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" /> Save Schedule Rule
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

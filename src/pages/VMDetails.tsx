import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Server,
  Play,
  Square,
  Cpu,
  HardDrive,
  Activity,
  DollarSign,
  Zap,
  Globe,
  Clock,
  ShieldAlert,
  CheckCircle,
  TrendingDown,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/StatusBadge';
import { OptimizationModal } from '../components/OptimizationModal';

export const VMDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { vms, toggleVMStatus, deleteVM, optimizations, applyOptimization, ignoreOptimization } = useApp();

  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);

  const vm = vms.find((v) => v.id === id);

  if (!vm) {
    return (
      <div className="p-12 text-center space-y-4">
        <Server className="w-12 h-12 text-slate-600 mx-auto" />
        <h2 className="text-lg font-bold text-white">Virtual Machine Not Found</h2>
        <p className="text-xs text-slate-400">The requested VM instance with ID {id} does not exist or was decommissioned.</p>
        <button
          onClick={() => navigate('/vms')}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs transition-colors"
        >
          Return to VM Management
        </button>
      </div>
    );
  }

  // Related optimization
  const matchingOpt = optimizations.find((o) => o.vmId === vm.id);

  // Time-series mock telemetry history
  const historyData = [
    { time: '00:00', cpu: Math.max(5, vm.cpuUsage - 15), ram: vm.ramUsage - 5, disk: vm.storageUsage, netIn: 120, netOut: 210 },
    { time: '04:00', cpu: Math.max(5, vm.cpuUsage - 22), ram: vm.ramUsage - 8, disk: vm.storageUsage, netIn: 80, netOut: 140 },
    { time: '08:00', cpu: Math.min(100, vm.cpuUsage + 10), ram: vm.ramUsage + 2, disk: vm.storageUsage, netIn: 340, netOut: 480 },
    { time: '12:00', cpu: vm.cpuUsage, ram: vm.ramUsage, disk: vm.storageUsage, netIn: 510, netOut: 720 },
    { time: '16:00', cpu: Math.min(100, vm.cpuUsage + 5), ram: vm.ramUsage + 1, disk: vm.storageUsage, netIn: 480, netOut: 650 },
    { time: '20:00', cpu: Math.max(5, vm.cpuUsage - 8), ram: vm.ramUsage - 3, disk: vm.storageUsage, netIn: 290, netOut: 390 },
  ];

  return (
    <div className="space-y-6">
      {/* Top Back Navigation Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/vms')}
          className="flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to VM Inventory</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => toggleVMStatus(vm.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono flex items-center gap-1.5 transition-colors ${
              vm.status === 'Running'
                ? 'bg-amber-950 text-amber-300 border border-amber-800 hover:bg-amber-900'
                : 'bg-emerald-950 text-emerald-300 border border-emerald-800 hover:bg-emerald-900'
            }`}
          >
            {vm.status === 'Running' ? (
              <>
                <Square className="w-3.5 h-3.5 fill-amber-300" />
                <span>Stop Instance</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-emerald-300" />
                <span>Start Instance</span>
              </>
            )}
          </button>

          <button
            onClick={() => {
              if (confirm(`Decommission and delete ${vm.name}?`)) {
                deleteVM(vm.id);
                navigate('/vms');
              }
            }}
            className="px-3 py-1.5 bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800 rounded-xl text-xs font-mono font-semibold transition-colors"
          >
            Decommission
          </button>
        </div>
      </div>

      {/* VM Main Metadata Banner */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-sm">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white font-mono">{vm.name}</h1>
            <StatusBadge status={vm.status} />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-400">
            <span className="flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 text-blue-400" /> {vm.provider} ({vm.region})
            </span>
            <span>·</span>
            <span>OS: {vm.os}</span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-emerald-400" /> Uptime: {vm.uptime}
            </span>
            <span>·</span>
            <span>IP: {vm.ipAddress}</span>
          </div>
        </div>

        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-right font-mono shrink-0">
          <div className="text-[11px] text-slate-400">Current Cost</div>
          <div className="text-2xl font-bold text-white">₹{(vm.hourlyCost || 0).toFixed(2)}/hr</div>
          <div className="text-[11px] text-slate-400">₹{(vm.monthlyCost || 0).toLocaleString()}/month</div>
        </div>
      </div>

      {/* Resource Spec Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>CPU Load</span>
            <Cpu className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">{vm.cpuUsage}%</div>
          <div className="text-[11px] text-slate-400 font-mono">{vm.vCpuCount} vCPU Allocation</div>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>RAM Memory</span>
            <Activity className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">{vm.ramUsage}%</div>
          <div className="text-[11px] text-slate-400 font-mono">{vm.ramGb} GB RAM Memory</div>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>Disk Storage</span>
            <HardDrive className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">{vm.storageUsage}%</div>
          <div className="text-[11px] text-slate-400 font-mono">{vm.diskGb} GB SSD Volume</div>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>Priority Tier</span>
            <ShieldAlert className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-lg font-bold text-white font-mono truncate">{vm.priority.split(' – ')[1]}</div>
          <div className="text-[11px] text-slate-400 font-mono">{vm.priority.split(' – ')[0]}</div>
        </div>
      </div>

      {/* Optimization Recommendation Box */}
      {matchingOpt && (
        <div className="p-5 bg-slate-900 border border-amber-800/70 rounded-lg space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs">
              <Zap className="w-4 h-4" /> Rightsizing Recommendation
            </div>
            <span className="text-xs font-mono tabular-nums text-emerald-400 font-medium">
              Potential Savings: ₹{(matchingOpt.potentialSavingsMonthly || 0).toLocaleString()}/month
            </span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">{matchingOpt.reason}</p>

          <div className="pt-2 flex items-center gap-2.5">
            <button
              onClick={() => setSelectedOptId(matchingOpt.id)}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded-md transition-colors"
            >
              Apply Recommendation
            </button>
            <button
              onClick={() => ignoreOptimization(matchingOpt.id)}
              className="px-3.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-medium rounded-md transition-colors"
            >
              Ignore
            </button>
          </div>
        </div>
      )}

      {/* Time-Series Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CPU Telemetry Chart */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-blue-400" /> CPU Utilization Over Time (%)
            </h3>
            <span className="text-[10px] font-mono text-slate-400">24-Hour Telemetry</span>
          </div>
          <div className="h-48 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historyData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                <Area type="monotone" dataKey="cpu" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* RAM Telemetry Chart */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-purple-400" /> RAM Utilization Over Time (%)
            </h3>
            <span className="text-[10px] font-mono text-slate-400">24-Hour Telemetry</span>
          </div>
          <div className="h-48 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historyData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                <Area type="monotone" dataKey="ram" stroke="#a855f7" fill="#a855f7" fillOpacity={0.2} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Optimization Confirmation Modal */}
      <OptimizationModal
        optimization={optimizations.find((o) => o.id === selectedOptId) || null}
        isOpen={!!selectedOptId}
        onClose={() => setSelectedOptId(null)}
        onConfirm={(optId) => applyOptimization(optId)}
      />
    </div>
  );
};

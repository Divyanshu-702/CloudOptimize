import React, { useMemo, useState } from 'react';
import {
  Server,
  Play,
  Square,
  Cpu,
  DollarSign,
  TrendingDown,
  Activity,
  ArrowRight,
  Sliders,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { useLayout } from '../context/LayoutContext';
import { StatCard } from '../components/StatCard';
import { HeatmapCard } from '../components/HeatmapCard';
import { Link } from 'react-router-dom';
import {
  defaultOpts,
  defaultTasks,
  defaultVMCluster,
  scheduleBasic,
  scheduleHybrid,
} from '../utils/optiSchedEngine';

export const Dashboard: React.FC = () => {
  const { kpis, activityLogs, vms, optimizations } = useApp();
  const { gridCols, density } = useLayout();
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('24h');

  const schedulerSnapshot = useMemo(() => {
    const tasks = defaultTasks(4);
    const cluster = defaultVMCluster();
    const opts = defaultOpts();
    const fcfs = scheduleBasic(tasks, cluster, 'FCFS');
    const hybrid = scheduleHybrid(tasks, cluster, opts);
    const costReduction =
      fcfs.totalCost > 0
        ? ((fcfs.totalCost - hybrid.totalCost) / fcfs.totalCost) * 100
        : 0;
    return {
      makespan: hybrid.makespan,
      utilization: hybrid.utilization,
      costReduction,
    };
  }, []);

  const getChartData = () => {
    if (timeRange === '24h') {
      return [
        { time: '00:00', cpu: 38, ram: 48 },
        { time: '04:00', cpu: 28, ram: 42 },
        { time: '08:00', cpu: 52, ram: 58 },
        { time: '12:00', cpu: 68, ram: 65 },
        { time: '16:00', cpu: 62, ram: 61 },
        { time: '20:00', cpu: 48, ram: 56 },
      ];
    }
    if (timeRange === '7d') {
      return [
        { time: 'Mon', cpu: 42, ram: 50 },
        { time: 'Tue', cpu: 58, ram: 62 },
        { time: 'Wed', cpu: 64, ram: 68 },
        { time: 'Thu', cpu: 51, ram: 55 },
        { time: 'Fri', cpu: 49, ram: 54 },
        { time: 'Sat', cpu: 32, ram: 44 },
        { time: 'Sun', cpu: 28, ram: 40 },
      ];
    }
    return [
      { time: 'Week 1', cpu: 40, ram: 48 },
      { time: 'Week 2', cpu: 52, ram: 58 },
      { time: 'Week 3', cpu: 61, ram: 64 },
      { time: 'Week 4', cpu: 48, ram: 56 },
    ];
  };

  const chartData = getChartData();

  const healthData = [
    { name: 'Running', value: kpis.runningVMs, color: '#10b981' },
    { name: 'Stopped', value: kpis.stoppedVMs, color: '#64748b' },
    { name: 'Warning', value: kpis.warningVMs, color: '#d97706' },
    { name: 'Critical', value: kpis.criticalVMs, color: '#e11d48' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white tracking-tight">
            Infrastructure Overview
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Virtual machine fleet status, utilization trends, and OptiSched-X scheduling metrics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/scheduler"
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md text-xs transition-colors inline-flex items-center gap-1.5"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Open Hybrid Scheduler</span>
          </Link>
          <Link
            to="/vms"
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-md text-xs font-medium transition-colors inline-flex items-center gap-1.5"
          >
            <Server className="w-3.5 h-3.5 text-slate-400" />
            <span>Instances</span>
          </Link>
          <Link
            to="/optimization"
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-md text-xs font-medium transition-colors inline-flex items-center gap-1.5"
          >
            <Sliders className="w-3.5 h-3.5 text-slate-400" />
            <span>Recommendations ({optimizations.length})</span>
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div
        className={`grid transition-all duration-200 ${
          gridCols === 5
            ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5'
            : gridCols === 4
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            : gridCols === 3
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            : 'grid-cols-1 sm:grid-cols-2'
        } ${density === 'compact' ? 'gap-2.5' : density === 'spacious' ? 'gap-6' : 'gap-4'}`}
      >
        <StatCard
          title="Total Instances"
          value={kpis.totalVMs}
          subtitle="Provisioned nodes"
          icon={Server}
        />

        <StatCard
          title="Running"
          value={kpis.runningVMs}
          subtitle={`${Math.round((kpis.runningVMs / (kpis.totalVMs || 1)) * 100)}% of fleet`}
          icon={Play}
        />

        <StatCard
          title="Stopped"
          value={kpis.stoppedVMs}
          subtitle="Powered off"
          icon={Square}
        />

        <StatCard
          title="Average CPU"
          value={`${kpis.avgCpuUsage}%`}
          subtitle="Fleet compute load"
          icon={Cpu}
          trend={{ value: '-4.0%', isPositive: true }}
        />

        <StatCard
          title="Average Memory"
          value={`${kpis.avgRamUsage}%`}
          subtitle="Allocated RAM"
          icon={Activity}
          trend={{ value: '-1.2%', isPositive: true }}
        />

        <StatCard
          title="Monthly Spend"
          value={`₹${(kpis.monthlyCost || 0).toLocaleString()}`}
          subtitle="Current run-rate"
          icon={DollarSign}
        />

        <StatCard
          title="Identifiable Savings"
          value={`₹${(kpis.potentialMonthlySavings || 0).toLocaleString()}`}
          subtitle="Monthly rightsizing"
          icon={TrendingDown}
        />

        <StatCard
          title="Hybrid Makespan"
          value={`${schedulerSnapshot.makespan.toFixed(2)}u`}
          subtitle={`${schedulerSnapshot.utilization.toFixed(1)}% cluster util`}
          icon={Sliders}
          trend={{
            value: `${schedulerSnapshot.costReduction >= 0 ? '-' : '+'}${Math.abs(schedulerSnapshot.costReduction).toFixed(1)}% cost`,
            isPositive: schedulerSnapshot.costReduction >= 0,
          }}
        />
      </div>

      {/* Main Telemetry & Health Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-white">Resource Utilization</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Aggregate CPU and memory utilization across active nodes
              </p>
            </div>

            <div className="inline-flex border border-slate-800 rounded-md overflow-hidden bg-slate-950 text-xs">
              {(['24h', '7d', '30d'] as const).map((range) => (
                <button
                  key={range}
                  onClick={() => setTimeRange(range)}
                  className={`px-3 py-1 font-mono transition-colors ${
                    timeRange === range
                      ? 'bg-slate-800 text-white font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {range}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 sm:h-72 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCpu" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorRam" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#94a3b8" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#222630" vertical={false} />
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121419',
                    borderColor: '#222630',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="cpu"
                  name="CPU (%)"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorCpu)"
                />
                <Area
                  type="monotone"
                  dataKey="ram"
                  name="Memory (%)"
                  stroke="#94a3b8"
                  strokeWidth={1.75}
                  fillOpacity={1}
                  fill="url(#colorRam)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fleet Health Distribution */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-lg p-5 flex flex-col justify-between space-y-4">
          <div className="pb-3 border-b border-slate-800">
            <h3 className="text-sm font-semibold text-white">Instance Health</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              State distribution across {kpis.totalVMs} nodes
            </p>
          </div>

          <div className="h-44 w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={healthData}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={72}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {healthData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121419',
                    borderColor: '#222630',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-semibold font-mono tabular-nums text-white">
                {kpis.totalVMs}
              </span>
              <span className="text-[11px] text-slate-500">Instances</span>
            </div>
          </div>

          <div className="divide-y divide-slate-800 border-t border-slate-800 text-xs">
            {healthData.map((item) => (
              <div key={item.name} className="py-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-slate-300">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-mono tabular-nums font-medium text-white">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Heatmap */}
      <HeatmapCard vms={vms} />

      {/* Activity & Recommendations Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Recent Activity</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Latest node actions, schedule changes, and audit events
              </p>
            </div>
            <Link
              to="/history"
              className="text-xs text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-1"
            >
              <span>Audit Log</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-800">
            {activityLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="px-5 py-3 flex items-start justify-between gap-4 text-xs hover:bg-slate-800/30 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-slate-200">
                    <span className="font-mono font-medium text-white">{log.vmName}</span>{' '}
                    <span className="text-slate-500">&middot;</span>{' '}
                    <span className="text-blue-400">{log.action}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                    {log.details || `Updated by ${log.user}`}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[11px] text-slate-500 font-mono tabular-nums block">
                    {log.timestamp}
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      log.status === 'Success'
                        ? 'text-emerald-400'
                        : log.status === 'Warning'
                        ? 'text-amber-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {log.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cost Reduction Opportunities */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-lg overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">Rightsizing Opportunities</h3>
                <p className="text-xs text-slate-400 mt-0.5">Pending compute optimizations</p>
              </div>
              <Link
                to="/optimization"
                className="text-xs text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-1"
              >
                <span>View all ({optimizations.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-800">
              {optimizations.slice(0, 3).map((opt) => (
                <div key={opt.id} className="px-5 py-3.5 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-medium text-white">{opt.vmName}</span>
                    <span className="font-mono tabular-nums text-emerald-400 font-medium">
                      Save ₹{(opt.potentialSavingsMonthly || 0).toLocaleString()}/mo
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{opt.reason}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="px-5 py-3.5 border-t border-slate-800 flex items-center gap-2">
            <Link
              to="/scheduler"
              className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md text-xs transition-colors text-center"
            >
              Launch Hybrid Scheduler
            </Link>
            <Link
              to="/optimization"
              className="flex-1 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 font-medium rounded-md text-xs transition-colors text-center"
            >
              Review Recommendations
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

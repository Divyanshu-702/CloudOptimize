import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  TrendingDown,
  Calendar,
  PieChart as PieIcon,
  BarChart3,
  Clock,
  Loader2,
  CreditCard,
  Zap,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  Activity,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { StatCard } from '../components/StatCard';
import { BudgetModal } from '../components/BudgetModal';
import { analyticsService } from '../services/api';
import { useBilling, useBudget } from '../hooks';

export const CostAnalysis: React.FC = () => {
  const { vms, kpis, optimizations, showToast } = useApp();
  const { summary, loading: billingLoading, processUsageCharges } = useBilling();
  const { metrics: budgetMetrics, config: budgetConfig } = useBudget();
  const [dateRange, setDateRange] = useState<'30d' | '90d' | '1y'>('30d');
  const [costData, setCostData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [autoPayActive, setAutoPayActive] = useState(true);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    analyticsService
      .getCost()
      .then((res) => {
        if (res.data?.success) {
          setCostData(res.data.data);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [vms, optimizations]);

  const handleSyncUsage = async () => {
    setIsSyncing(true);
    const ok = await processUsageCharges();
    setIsSyncing(false);
    if (ok) {
      showToast('Active VM usage hours & pending charges synchronized', 'success');
    }
  };

  const totalHourlyCost = costData?.totalHourly || vms.reduce((sum, v) => sum + v.hourlyCost, 0);
  const totalDailyCost = costData?.totalDaily || totalHourlyCost * 24;
  const totalMonthlyCost = costData?.totalMonthly || kpis.monthlyCost;
  const potentialMonthlySavings = costData?.potentialMonthlySavings || kpis.potentialMonthlySavings;
  const potentialDailySavings = potentialMonthlySavings / 30;

  // VM Cost comparison bar chart data from backend
  const vmCostData = costData?.costByVM || vms.map((v) => ({
    name: v.name.replace('VM-', ''),
    monthly: v.monthlyCost,
    provider: v.provider,
  }));

  // Cost Distribution by Provider from backend
  const providerCostData = costData?.costByProvider || [
    { name: 'AWS', value: vms.filter((v) => v.provider === 'AWS').reduce((s, v) => s + v.monthlyCost, 0), color: '#f59e0b' },
    { name: 'GCP', value: vms.filter((v) => v.provider === 'GCP').reduce((s, v) => s + v.monthlyCost, 0), color: '#06b6d4' },
    { name: 'Azure', value: vms.filter((v) => v.provider === 'Azure').reduce((s, v) => s + v.monthlyCost, 0), color: '#3b82f6' },
    { name: 'DigitalOcean', value: vms.filter((v) => v.provider === 'DigitalOcean').reduce((s, v) => s + v.monthlyCost, 0), color: '#a855f7' },
  ].filter((p) => p.value > 0);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white font-mono tracking-tight">Cloud Cost & Financial Analytics</h1>
          <p className="text-xs text-slate-400 mt-0.5">Comprehensive multi-cloud financial breakdown, unit costs, and savings trajectory.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsBudgetModalOpen(true)}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-mono font-bold text-xs rounded-xl transition-all shadow-md flex items-center gap-1.5"
          >
            <DollarSign className="w-4 h-4" /> Edit Budget Limits
          </button>

          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-mono">
            {(['30d', '90d', '1y'] as const).map((range) => (
              <button
                key={range}
                onClick={() => setDateRange(range)}
                className={`px-3 py-1.5 rounded-lg transition-colors font-semibold ${
                  dateRange === range ? 'bg-blue-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {range.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Budget Spending Limit & Alert Banner */}
      <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm font-mono">
        <div className="flex-1 w-full space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-white font-bold flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              Monthly Cloud Budget Tracker
            </span>
            <span className="text-slate-300 font-bold">
              ₹{(budgetMetrics?.totalMonthlySpend || totalMonthlyCost).toLocaleString()} / ₹{(budgetMetrics?.monthlyThreshold || 50000).toLocaleString()}
              <span className="text-emerald-400 ml-2">({budgetMetrics?.usedPercent || Math.round((totalMonthlyCost/50000)*100)}% Used)</span>
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
            <div
              className={`h-full transition-all duration-500 ${
                (budgetMetrics?.usedPercent || 0) >= 100
                  ? 'bg-rose-500'
                  : (budgetMetrics?.usedPercent || 0) >= (budgetConfig?.warningThresholdPercent || 80)
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.min(100, budgetMetrics?.usedPercent || 50)}%` }}
            />
          </div>
        </div>

        <button
          onClick={() => setIsBudgetModalOpen(true)}
          className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5"
        >
          <Activity className="w-3.5 h-3.5 text-blue-400" />
          Configure Alert Limits
        </button>
      </div>

      {/* Top 5 Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Total Hourly Spend"
          value={`₹${totalHourlyCost.toFixed(2)}`}
          subtitle="Rate per hour"
          icon={Clock}
          colorScheme="blue"
        />

        <StatCard
          title="Total Daily Spend"
          value={`₹${Math.round(totalDailyCost || 0).toLocaleString()}`}
          subtitle="24-hour rate"
          icon={Calendar}
          colorScheme="blue"
        />

        <StatCard
          title="Total Monthly Spend"
          value={`₹${(totalMonthlyCost || 0).toLocaleString()}`}
          subtitle="30-day projection"
          icon={DollarSign}
          colorScheme="amber"
        />

        <StatCard
          title="Potential Daily Savings"
          value={`₹${Math.round(potentialDailySavings || 0).toLocaleString()}`}
          subtitle="Identified daily waste"
          icon={TrendingDown}
          colorScheme="emerald"
        />

        <StatCard
          title="Potential Monthly Savings"
          value={`₹${(potentialMonthlySavings || 0).toLocaleString()}`}
          subtitle="Identified rightsizing waste"
          icon={TrendingDown}
          colorScheme="emerald"
        />
      </div>

      {/* ========================================== */}
      {/* BILLING OVERVIEW SECTION                   */}
      {/* ========================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-md">
        {/* Billing Header Banner */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-start gap-3">
            <div className="p-3 bg-blue-600/10 text-blue-400 border border-blue-500/20 rounded-xl mt-0.5">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white font-mono tracking-tight">Billing Overview & Active Resource Metering</h2>
                <span className="px-2.5 py-0.5 bg-emerald-950 text-emerald-400 border border-emerald-800 rounded-full text-[10px] font-mono font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Live Metering Active
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                Real-time active resource usage tracking, accrued pending charges, projected spend trajectory, and auto-pay card status.
              </p>
            </div>
          </div>

          <button
            onClick={handleSyncUsage}
            disabled={isSyncing}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-mono text-xs font-semibold rounded-xl transition-all shadow-sm shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing Usage...' : 'Sync Active Hours'}
          </button>
        </div>

        {/* 3 Billing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1: Current Month Usage */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3 relative overflow-hidden">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span className="uppercase tracking-wider font-semibold">Current Month Usage</span>
              <Activity className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white font-mono">
                ₹{(summary?.totalPendingAmount ?? 0).toLocaleString()}
                <span className="text-xs text-amber-400 ml-2 font-normal font-sans">(Pending)</span>
              </div>
              <div className="text-xs text-slate-400 font-mono mt-1 flex items-center gap-2">
                <span className="text-cyan-400 font-bold">{(summary?.totalActiveUsageHours ?? 0).toFixed(1)} hrs</span> active compute time
                <span className="text-slate-600">|</span>
                <span>{summary?.totalActiveVMs ?? vms.length} VMs running</span>
              </div>
            </div>
            <div className="text-[11px] text-slate-500 font-mono border-t border-slate-900 pt-2 flex items-center justify-between">
              <span>Billed hourly on active runtime</span>
              <span className="text-emerald-400 font-bold">Accruing</span>
            </div>
          </div>

          {/* Card 2: Projected Spending vs Budget */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span className="uppercase tracking-wider font-semibold">Projected Monthly Spend</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white font-mono">
                ₹{(summary?.projectedMonthlySpend ?? totalMonthlyCost).toLocaleString()}
                <span className="text-xs text-slate-500 font-normal"> / ₹50,000 Budget Cap</span>
              </div>
              {/* Budget Progress Bar */}
              <div className="w-full bg-slate-900 h-2 rounded-full mt-2 overflow-hidden border border-slate-800">
                <div
                  className="bg-amber-400 h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(((summary?.projectedMonthlySpend ?? totalMonthlyCost) / 50000) * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>
            <div className="text-[11px] text-slate-400 font-mono flex items-center justify-between pt-1">
              <span>Budget Utilized:</span>
              <span className="font-bold text-amber-400">
                {Math.round(((summary?.projectedMonthlySpend ?? totalMonthlyCost) / 50000) * 100)}%
              </span>
            </div>
          </div>

          {/* Card 3: Payment Method Status */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span className="uppercase tracking-wider font-semibold">Payment Method Status</span>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-slate-900 border border-slate-800 rounded text-slate-300">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white font-mono">Visa •••• 4242</div>
                    <div className="text-[10px] text-slate-400 font-mono">Corporate Primary Card</div>
                  </div>
                </div>
                <span className="px-2 py-0.5 bg-emerald-950 text-emerald-400 border border-emerald-800 rounded text-[10px] font-mono font-bold">
                  Auto-Pay
                </span>
              </div>
              <div className="text-[11px] text-slate-400 font-mono pt-1 flex items-center justify-between">
                <span>Next Auto-Charge:</span>
                <span className="text-white font-semibold">Oct 1, 2026</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recharts Trajectory & Usage Chart */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-400" />
                Active Usage Trajectory vs Monthly Budget (₹)
              </h3>
              <p className="text-[11px] text-slate-400">Accrued daily active charges vs estimated monthly budget trajectory</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono">
              <span className="flex items-center gap-1.5 text-blue-400">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span> Accrued Charges
              </span>
              <span className="flex items-center gap-1.5 text-amber-400">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span> Budget Limit
              </span>
            </div>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={[
                  { day: 'Sep 01', Accrued: 1200, Budget: 50000 },
                  { day: 'Sep 05', Accrued: 3400, Budget: 50000 },
                  { day: 'Sep 10', Accrued: 6100, Budget: 50000 },
                  { day: 'Sep 15', Accrued: 8900, Budget: 50000 },
                  { day: 'Sep 20', Accrued: 11500, Budget: 50000 },
                  { day: 'Sep 25', Accrued: 14200, Budget: 50000 },
                  { day: 'Sep 28', Accrued: summary?.totalPendingAmount || 16800, Budget: 50000 },
                  { day: 'Sep 30 (Est)', Accrued: summary?.projectedMonthlySpend || 18615, Budget: 50000 },
                ]}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="accruedGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, 'Amount']}
                />
                <Area type="monotone" dataKey="Accrued" stroke="#3b82f6" strokeWidth={2.5} fillOpacity={1} fill="url(#accruedGradient)" />
                <Line type="monotone" dataKey="Budget" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Active VM Metering Table */}
        {summary?.vmBreakdown && summary.vmBreakdown.length > 0 && (
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h4 className="text-xs font-bold text-white font-mono uppercase tracking-wider flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                Active Instance Metering & Accrued Charges
              </h4>
              <span className="text-[10px] text-slate-400 font-mono">Updated real-time</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-2.5">Instance Name</th>
                    <th className="p-2.5">Provider & Region</th>
                    <th className="p-2.5">Hourly Rate</th>
                    <th className="p-2.5">Active Usage Hours</th>
                    <th className="p-2.5">Accrued Pending Charge</th>
                    <th className="p-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {summary.vmBreakdown.map((item) => (
                    <tr key={item.vmId} className="hover:bg-slate-900/40">
                      <td className="p-2.5 font-bold text-white flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                        {item.vmName}
                      </td>
                      <td className="p-2.5 text-slate-400">{item.provider} ({item.region})</td>
                      <td className="p-2.5 text-slate-300">₹{item.hourlyRate.toFixed(2)}/hr</td>
                      <td className="p-2.5 text-cyan-400 font-bold">{item.activeHours.toFixed(1)} hrs</td>
                      <td className="p-2.5 text-amber-400 font-bold">₹{item.pendingCharge.toLocaleString()}</td>
                      <td className="p-2.5">
                        <span className="px-2 py-0.5 bg-amber-950/80 text-amber-400 border border-amber-800/60 rounded text-[10px] font-bold">
                          PENDING
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Cost Comparison & Distribution Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Cost per VM Bar Chart (7 Cols) */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-400" />
                Monthly Cost Comparison by Instance (₹)
              </h2>
              <p className="text-[11px] text-slate-400">Monthly expenditure per virtual machine</p>
            </div>
            {loading && <Loader2 className="w-4 h-4 animate-spin text-blue-400" />}
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vmCostData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} angle={-30} textAnchor="end" />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                />
                <Bar dataKey="monthly" name="Monthly Spend (₹)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Provider Distribution Donut Chart (5 Cols) */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm flex flex-col justify-between">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-white font-mono flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-emerald-400" />
              Spend Distribution by Cloud Provider
            </h2>
            <p className="text-[11px] text-slate-400">AWS vs GCP vs Azure vs DigitalOcean</p>
          </div>

          <div className="h-48 w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={providerCostData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {providerCostData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-2">
            {providerCostData.map((p: any) => (
              <div key={p.name} className="p-2 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold" style={{ color: p.color }}>
                  ● {p.name}
                </span>
                <span className="font-bold text-white">₹{(p.value || 0).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Detailed Cost Breakdown Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
        <h2 className="text-sm font-bold text-white font-mono border-b border-slate-800 pb-3">
          Detailed Financial Ledger per Instance
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-slate-950 text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="p-3">VM Name</th>
                <th className="p-3">Provider</th>
                <th className="p-3">Hourly Rate</th>
                <th className="p-3">Daily Spend</th>
                <th className="p-3">Monthly Spend</th>
                <th className="p-3">Identified Savings</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300 font-mono">
              {vms.map((vm) => {
                const opt = optimizations.find((o) => o.vmId === vm.id);
                return (
                  <tr key={vm.id} className="hover:bg-slate-800/40">
                    <td className="p-3 font-bold text-white">{vm.name}</td>
                    <td className="p-3">{vm.provider}</td>
                    <td className="p-3">₹{(vm.hourlyCost || 0).toFixed(2)}/hr</td>
                    <td className="p-3">₹{Math.round((vm.hourlyCost || 0) * 24).toLocaleString()}/day</td>
                    <td className="p-3 font-bold text-white">₹{(vm.monthlyCost || 0).toLocaleString()}/mo</td>
                    <td className="p-3">
                      {opt ? (
                        <span className="text-emerald-400 font-bold">
                          ₹{(opt.potentialSavingsMonthly || 0).toLocaleString()}/mo
                        </span>
                      ) : (
                        <span className="text-slate-500 font-normal">₹0</span>
                      )}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        vm.status === 'Running' ? 'bg-emerald-950 text-emerald-400' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {vm.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Budget & Alert Threshold Modal */}
      <BudgetModal
        isOpen={isBudgetModalOpen}
        onClose={() => setIsBudgetModalOpen(false)}
      />
    </div>
  );
};

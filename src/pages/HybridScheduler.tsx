import React, { useMemo, useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  ZAxis,
  ReferenceDot,
  Cell,
} from 'recharts';
import {
  Download,
  RotateCcw,
  Shuffle,
  Code2,
  X,
  Copy,
  Check,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  defaultOpts,
  defaultTasks,
  defaultVMCluster,
  runMainComparison,
  buildAllocationRows,
  runAblationStudy,
  runTimeCostTradeoff,
  runScalabilityStudy,
  generateRandomWorkload,
  makeTasks,
  makeVMCluster,
  resultsToCSV,
  allocationToCSV,
  downloadCSVFile,
  HybridOptions,
  TaskWorkload,
  VMCluster,
  ScheduleResult,
  GanttSegment,
} from '../utils/optiSchedEngine';

type WorkbenchTab = 'overview' | 'gantt' | 'ablation' | 'scalability';

const ALG_COLORS: Record<string, string> = {
  FCFS: '#64748b',
  SJF: '#94a3b8',
  'Round Robin': '#d97706',
  Hybrid: '#2563eb',
};

const MATLAB_ASSET_URL = '/assets/aistudio/OptiSchedX_61c6fa76.m';

function getTaskFill(taskIndex: number, totalTasks: number): string {
  const hue = Math.round(((taskIndex * 137.508) % 360));
  const sat = 42;
  const light = 42 + ((taskIndex % 3) * 6);
  return `hsl(${hue}, ${sat}%, ${light}%)`;
}

const GanttPanel: React.FC<{
  result: ScheduleResult;
  tasks: TaskWorkload;
  vmCount: number;
  title: string;
}> = ({ result, tasks, vmCount, title }) => {
  const [hovered, setHovered] = useState<GanttSegment | null>(null);
  const maxTime = Math.max(result.makespan, 1);
  const tickCount = 8;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => (maxTime * i) / tickCount);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Makespan <span className="font-mono tabular-nums text-slate-200">{result.makespan.toFixed(2)}</span> ·{' '}
            Utilization <span className="font-mono tabular-nums text-slate-200">{result.utilization.toFixed(1)}%</span> ·{' '}
            Red border indicates HCF &ge; {tasks.hcfThreshold}
          </p>
        </div>
        {hovered ? (
          <div className="text-xs font-mono tabular-nums text-slate-300 flex items-center gap-3">
            <span className="text-white font-semibold">T{hovered.taskId}</span>
            <span>M{hovered.vmId}</span>
            <span>HCF {hovered.hcf}</span>
            <span>
              {hovered.start.toFixed(2)} &rarr; {hovered.end.toFixed(2)} ({(hovered.end - hovered.start).toFixed(2)}u)
            </span>
          </div>
        ) : (
          <span className="text-xs text-slate-500">Hover any execution slice to inspect timings</span>
        )}
      </div>

      <div className="p-4 overflow-x-auto">
        <div className="min-w-[680px]">
          <div className="space-y-1.5">
            {Array.from({ length: vmCount }, (_, vmIdx) => {
              const vmSegs = result.seg.filter((s) => s.vmIndex === vmIdx);
              const busy = result.busy[vmIdx] ?? 0;
              return (
                <div key={vmIdx} className="flex items-center gap-3">
                  <div className="w-10 shrink-0 text-right font-mono tabular-nums text-xs text-slate-400">
                    M{vmIdx + 1}
                  </div>
                  <div className="relative flex-1 h-7 bg-slate-950 border border-slate-800 rounded-sm overflow-hidden">
                    {ticks.slice(1, -1).map((tick, idx) => (
                      <div
                        key={idx}
                        className="absolute top-0 bottom-0 w-px bg-slate-800/70 pointer-events-none"
                        style={{ left: `${(tick / maxTime) * 100}%` }}
                      />
                    ))}
                    {vmSegs.map((seg, sIdx) => {
                      const leftPct = (seg.start / maxTime) * 100;
                      const widthPct = Math.max(((seg.end - seg.start) / maxTime) * 100, 0.6);
                      const isActive =
                        hovered &&
                        hovered.taskId === seg.taskId &&
                        hovered.vmId === seg.vmId &&
                        hovered.start === seg.start;
                      return (
                        <div
                          key={sIdx}
                          onMouseEnter={() => setHovered(seg)}
                          onMouseLeave={() => setHovered(null)}
                          className={`absolute top-0.5 bottom-0.5 flex items-center justify-center text-[10px] font-mono font-semibold text-white select-none cursor-default transition-opacity ${
                            isActive ? 'z-10 ring-1 ring-white' : 'opacity-95 hover:opacity-100'
                          }`}
                          style={{
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                            backgroundColor: getTaskFill(seg.taskIndex, tasks.ET.length),
                            border: seg.isHighTier ? '2px solid #dc2626' : '1px solid rgba(15,23,42,0.75)',
                            borderRadius: '2px',
                          }}
                          title={`T${seg.taskId} on M${seg.vmId} | HCF=${seg.hcf} | ${seg.start.toFixed(2)}–${seg.end.toFixed(2)}`}
                        >
                          {widthPct > 3.2 ? `T${seg.taskId}` : ''}
                        </div>
                      );
                    })}
                  </div>
                  <div className="w-14 shrink-0 text-right font-mono tabular-nums text-[11px] text-slate-500">
                    {busy.toFixed(1)}u
                  </div>
                </div>
              );
            })}
          </div>

          {/* Time Axis */}
          <div className="flex items-center gap-3 mt-2 pt-1.5 border-t border-slate-800">
            <div className="w-10 shrink-0 text-right text-[10px] text-slate-500">Time</div>
            <div className="relative flex-1 h-4">
              {ticks.map((tick, idx) => (
                <span
                  key={idx}
                  className="absolute text-[10px] font-mono tabular-nums text-slate-500 -translate-x-1/2"
                  style={{
                    left: `${(tick / maxTime) * 100}%`,
                    transform:
                      idx === 0
                        ? 'translateX(0)'
                        : idx === ticks.length - 1
                        ? 'translateX(-100%)'
                        : 'translateX(-50%)',
                  }}
                >
                  {tick.toFixed(1)}
                </span>
              ))}
            </div>
            <div className="w-14 shrink-0 text-right text-[10px] text-slate-500">Busy</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const HybridScheduler: React.FC = () => {
  const [opts, setOpts] = useState<HybridOptions>(() => defaultOpts());
  const [tasks, setTasks] = useState<TaskWorkload>(() => defaultTasks(4));
  const [vms, setVms] = useState<VMCluster>(() => defaultVMCluster());
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('overview');
  const [ganttCompareAlg, setGanttCompareAlg] = useState<'SJF' | 'FCFS' | 'Round Robin'>('SJF');
  const [scalabilitySeeds, setScalabilitySeeds] = useState<number>(30);
  const [seedCounter, setSeedCounter] = useState<number>(1);

  // Source code drawer state
  const [showMatlabSource, setShowMatlabSource] = useState(false);
  const [matlabCode, setMatlabCode] = useState<string>('');
  const [loadingCode, setLoadingCode] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (showMatlabSource && !matlabCode) {
      setLoadingCode(true);
      fetch(MATLAB_ASSET_URL)
        .then((res) => (res.ok ? res.text() : Promise.reject(new Error('Failed to load script'))))
        .then((text) => setMatlabCode(text))
        .catch(() => setMatlabCode('% Unable to fetch source file from ' + MATLAB_ASSET_URL))
        .finally(() => setLoadingCode(false));
    }
  }, [showMatlabSource, matlabCode]);

  const comparison = useMemo(() => runMainComparison(tasks, vms, opts), [tasks, vms, opts]);
  const [rFcfs, rSjf, rRr, rHybrid] = comparison;

  const allocationRows = useMemo(
    () => buildAllocationRows(rHybrid, tasks, vms),
    [rHybrid, tasks, vms]
  );

  const ablationResults = useMemo(() => runAblationStudy(tasks, vms, opts), [tasks, vms, opts]);
  const tradeoffPoints = useMemo(() => runTimeCostTradeoff(tasks, vms, opts), [tasks, vms, opts]);

  const scalabilityData = useMemo(() => {
    if (activeTab !== 'scalability') return [];
    return runScalabilityStudy(vms, opts, [20, 50, 100, 200], scalabilitySeeds, tasks.hcfThreshold);
  }, [activeTab, vms, opts, scalabilitySeeds, tasks.hcfThreshold]);

  // VM Busy Time chart rows
  const vmBusyData = useMemo(() => {
    return Array.from({ length: vms.m }, (_, idx) => ({
      vm: `M${idx + 1}`,
      FCFS: Number((rFcfs.busy[idx] ?? 0).toFixed(2)),
      SJF: Number((rSjf.busy[idx] ?? 0).toFixed(2)),
      'Round Robin': Number((rRr.busy[idx] ?? 0).toFixed(2)),
      Hybrid: Number((rHybrid.busy[idx] ?? 0).toFixed(2)),
    }));
  }, [vms.m, rFcfs, rSjf, rRr, rHybrid]);

  const metricPanels: {
    key: keyof Pick<
      ScheduleResult,
      | 'avgWaiting'
      | 'avgTurnaround'
      | 'avgExecution'
      | 'avgResponse'
      | 'makespan'
      | 'utilization'
      | 'totalCost'
      | 'fairness'
    >;
    label: string;
    unit: string;
    higherIsBetter?: boolean;
  }[] = [
    { key: 'avgWaiting', label: 'Average Waiting Time', unit: 'time units' },
    { key: 'avgTurnaround', label: 'Average Turnaround Time', unit: 'time units' },
    { key: 'avgExecution', label: 'Average Execution Time', unit: 'time units' },
    { key: 'avgResponse', label: 'Average Response Time', unit: 'time units' },
    { key: 'makespan', label: 'Makespan', unit: 'time units' },
    { key: 'utilization', label: 'Resource Utilization', unit: '%', higherIsBetter: true },
    { key: 'totalCost', label: 'Total Cost', unit: 'cost units' },
    { key: 'fairness', label: 'Fairness (Jain Index)', unit: '0..1', higherIsBetter: true },
  ];

  const handleReset = () => {
    setOpts(defaultOpts());
    setTasks(defaultTasks(4));
    setVms(defaultVMCluster());
  };

  const handleRandomize = () => {
    const nextSeed = seedCounter + 1;
    setSeedCounter(nextSeed);
    setTasks(generateRandomWorkload(tasks.ET.length, nextSeed * 7919, tasks.hcfThreshold));
  };

  const updateWTime = (val: number) => {
    const clamped = Math.min(1, Math.max(0, Number(val.toFixed(2))));
    setOpts((prev) => ({
      ...prev,
      wTime: clamped,
      wCost: Number((1 - clamped).toFixed(2)),
    }));
  };

  const updateTaskField = (index: number, field: 'ET' | 'HCF', rawValue: number) => {
    const val = Math.max(1, Math.min(field === 'HCF' ? 5 : 50, Math.round(rawValue) || 1));
    setTasks((prev) => {
      const nextET = [...prev.ET];
      const nextHCF = [...prev.HCF];
      if (field === 'ET') nextET[index] = val;
      else nextHCF[index] = val;
      return makeTasks(nextET, nextHCF, prev.hcfThreshold);
    });
  };

  const addTaskRow = () => {
    setTasks((prev) => makeTasks([...prev.ET, 8], [...prev.HCF, 3], prev.hcfThreshold));
  };

  const removeTaskRow = (index: number) => {
    if (tasks.ET.length <= 2) return;
    setTasks((prev) =>
      makeTasks(
        prev.ET.filter((_, i) => i !== index),
        prev.HCF.filter((_, i) => i !== index),
        prev.hcfThreshold
      )
    );
  };

  const updateVmField = (
    index: number,
    field: 'Speed' | 'Rate' | 'S' | 'U' | 'F',
    rawValue: number
  ) => {
    const val = Math.max(1, Math.min(field === 'Rate' ? 50 : 10, Math.round(rawValue) || 1));
    setVms((prev) => {
      const next = {
        Speed: [...prev.Speed],
        Rate: [...prev.Rate],
        S: [...prev.S],
        U: [...prev.U],
        F: [...prev.F],
      };
      next[field][index] = val;
      return makeVMCluster(next.Speed, next.Rate, next.S, next.U, next.F);
    });
  };

  const handleCopyCode = () => {
    if (!matlabCode) return;
    navigator.clipboard.writeText(matlabCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const bestMetric = (
    rows: ScheduleResult[],
    key:
      | 'avgWaiting'
      | 'avgTurnaround'
      | 'avgExecution'
      | 'avgResponse'
      | 'makespan'
      | 'utilization'
      | 'totalCost'
      | 'fairness'
      | 'avgTurnaroundHigh',
    higherIsBetter = false
  ): number | null => {
    const vals = rows
      .map((r) => r[key])
      .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
    if (vals.length === 0) return null;
    return higherIsBetter ? Math.max(...vals) : Math.min(...vals);
  };

  const costDeltaVsFcfs =
    rFcfs.totalCost > 0
      ? ((rHybrid.totalCost - rFcfs.totalCost) / rFcfs.totalCost) * 100
      : 0;
  const makespanDeltaVsFcfs =
    rFcfs.makespan > 0
      ? ((rHybrid.makespan - rFcfs.makespan) / rFcfs.makespan) * 100
      : 0;

  const secondaryGanttResult =
    ganttCompareAlg === 'SJF' ? rSjf : ganttCompareAlg === 'FCFS' ? rFcfs : rRr;

  const activeTradeoffPoint = useMemo(() => {
    const rounded = Number(opts.wTime.toFixed(1));
    return tradeoffPoints.find((p) => p.wTime === rounded) ?? null;
  }, [tradeoffPoints, opts.wTime]);

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white tracking-tight">
            OptiSched-X Hybrid Scheduling Workbench
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            {tasks.ET.length} tasks &middot; {vms.m} heterogeneous VMs &middot; Quantum{' '}
            <span className="font-mono tabular-nums text-slate-300">{opts.quantum}</span> &middot; Weights{' '}
            <span className="font-mono tabular-nums text-slate-300">
              {opts.wTime.toFixed(1)} time / {opts.wCost.toFixed(1)} cost
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleRandomize}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-md text-xs font-medium transition-colors"
          >
            <Shuffle className="w-3.5 h-3.5 text-slate-400" />
            Randomize Tasks
          </button>
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-md text-xs font-medium transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            Reset Defaults
          </button>
          <button
            onClick={() => downloadCSVFile('OptiSchedX_Results.csv', resultsToCSV(comparison))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-md text-xs font-medium transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            Export Results CSV
          </button>
          <button
            onClick={() => setShowMatlabSource(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-medium transition-colors"
          >
            <Code2 className="w-3.5 h-3.5" />
            MATLAB Source (.m)
          </button>
        </div>
      </div>

      {/* Live Parameter Control Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-center">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400 font-medium">wTime / wCost</span>
              <span className="font-mono tabular-nums text-slate-200">
                {opts.wTime.toFixed(1)} / {opts.wCost.toFixed(1)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={opts.wTime}
              onChange={(e) => updateWTime(parseFloat(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400 font-medium">RR Quantum</span>
              <span className="font-mono tabular-nums text-slate-200">{opts.quantum.toFixed(1)}u</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={6}
              step={0.5}
              value={opts.quantum}
              onChange={(e) =>
                setOpts((prev) => ({ ...prev, quantum: parseFloat(e.target.value) }))
              }
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400 font-medium">VM Priority &alpha;</span>
              <span className="font-mono tabular-nums text-slate-200">{opts.alpha.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={opts.alpha}
              onChange={(e) =>
                setOpts((prev) => ({ ...prev, alpha: parseFloat(e.target.value) }))
              }
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400 font-medium">HCF Threshold</span>
              <span className="font-mono tabular-nums text-slate-200">&ge; {tasks.hcfThreshold}</span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={tasks.hcfThreshold}
              onChange={(e) => {
                const th = parseInt(e.target.value, 10);
                setTasks((prev) => ({ ...prev, hcfThreshold: th }));
              }}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <label className="flex items-center justify-between sm:justify-start gap-2.5 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={opts.useHCF}
              onChange={(e) => setOpts((prev) => ({ ...prev, useHCF: e.target.checked }))}
              className="w-4 h-4 rounded border-slate-700 accent-blue-600"
            />
            <div>
              <p className="text-xs font-medium text-slate-200">HCF Tiering</p>
              <p className="text-[11px] text-slate-500">High criticality first</p>
            </div>
          </label>

          <label className="flex items-center justify-between sm:justify-start gap-2.5 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={opts.useRR}
              onChange={(e) => setOpts((prev) => ({ ...prev, useRR: e.target.checked }))}
              className="w-4 h-4 rounded border-slate-700 accent-blue-600"
            />
            <div>
              <p className="text-xs font-medium text-slate-200">Long-Task RR</p>
              <p className="text-[11px] text-slate-500">Time-slice ET &gt; median</p>
            </div>
          </label>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
          <p className="text-xs text-slate-400 font-medium">Hybrid Makespan</p>
          <p className="text-2xl font-mono tabular-nums font-semibold text-white mt-1.5">
            {rHybrid.makespan.toFixed(2)}
            <span className="text-xs font-normal text-slate-500 ml-1">units</span>
          </p>
          <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
            <span className={makespanDeltaVsFcfs <= 0 ? 'text-emerald-400' : 'text-amber-400'}>
              {makespanDeltaVsFcfs <= 0 ? '' : '+'}
              {makespanDeltaVsFcfs.toFixed(1)}%
            </span>{' '}
            vs FCFS ({rFcfs.makespan.toFixed(2)})
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
          <p className="text-xs text-slate-400 font-medium">Hybrid Total Cost</p>
          <p className="text-2xl font-mono tabular-nums font-semibold text-white mt-1.5">
            {rHybrid.totalCost.toFixed(2)}
            <span className="text-xs font-normal text-slate-500 ml-1">units</span>
          </p>
          <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
            <span className={costDeltaVsFcfs <= 0 ? 'text-emerald-400' : 'text-amber-400'}>
              {costDeltaVsFcfs <= 0 ? '' : '+'}
              {costDeltaVsFcfs.toFixed(1)}%
            </span>{' '}
            vs FCFS ({rFcfs.totalCost.toFixed(2)})
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
          <p className="text-xs text-slate-400 font-medium">Cluster Utilization</p>
          <p className="text-2xl font-mono tabular-nums font-semibold text-white mt-1.5">
            {rHybrid.utilization.toFixed(1)}%
          </p>
          <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
            Jain Fairness {rHybrid.fairness.toFixed(3)} &middot; Avg Wait {rHybrid.avgWaiting.toFixed(2)}
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
          <p className="text-xs text-slate-400 font-medium">High-Tier Turnaround</p>
          <p className="text-2xl font-mono tabular-nums font-semibold text-white mt-1.5">
            {rHybrid.avgTurnaroundHigh !== null ? rHybrid.avgTurnaroundHigh.toFixed(2) : 'N/A'}
            {rHybrid.avgTurnaroundHigh !== null && (
              <span className="text-xs font-normal text-slate-500 ml-1">units</span>
            )}
          </p>
          <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
            SJF{' '}
            {rSjf.avgTurnaroundHigh !== null ? rSjf.avgTurnaroundHigh.toFixed(2) : 'N/A'} &middot; FCFS{' '}
            {rFcfs.avgTurnaroundHigh !== null ? rFcfs.avgTurnaroundHigh.toFixed(2) : 'N/A'}
          </p>
        </div>
      </div>

      {/* Underline Tab Navigation */}
      <div className="border-b border-slate-800 flex items-center gap-6 overflow-x-auto">
        {(
          [
            { id: 'overview', label: 'Comparison & Utilization' },
            { id: 'gantt', label: 'Gantt & Task Allocation' },
            { id: 'ablation', label: 'Ablation & Tradeoff' },
            { id: 'scalability', label: 'Scalability & Workload Editor' },
          ] as { id: WorkbenchTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-blue-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Comparison & Utilization */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Summary Results Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">Algorithm Performance Matrix</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Direct output equivalent of OptiSchedX_Results.csv across all 9 scheduling metrics
                </p>
              </div>
              <span className="text-xs text-slate-500">Best metric per column highlighted in green</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-medium">
                    <th className="py-2.5 px-4">Algorithm</th>
                    <th className="py-2.5 px-3 text-right">Avg Wait</th>
                    <th className="py-2.5 px-3 text-right">Avg Turnaround</th>
                    <th className="py-2.5 px-3 text-right">Avg Exec</th>
                    <th className="py-2.5 px-3 text-right">Avg Response</th>
                    <th className="py-2.5 px-3 text-right">Makespan</th>
                    <th className="py-2.5 px-3 text-right">Utilization</th>
                    <th className="py-2.5 px-3 text-right">Total Cost</th>
                    <th className="py-2.5 px-3 text-right">Fairness</th>
                    <th className="py-2.5 px-4 text-right">High-Tier TA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono tabular-nums">
                  {comparison.map((row) => {
                    const isHybrid = row.algorithm === 'Hybrid';
                    const cellClass = (
                      val: number | null,
                      best: number | null
                    ) => {
                      if (val !== null && best !== null && Math.abs(val - best) < 1e-6) {
                        return 'text-emerald-400 font-semibold';
                      }
                      return isHybrid ? 'text-white' : 'text-slate-300';
                    };

                    return (
                      <tr
                        key={row.algorithm}
                        className={isHybrid ? 'bg-blue-600/5' : 'hover:bg-slate-800/40'}
                      >
                        <td className="py-2.5 px-4 font-sans font-medium text-white flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-xs shrink-0"
                            style={{ backgroundColor: ALG_COLORS[row.algorithm] ?? '#64748b' }}
                          />
                          {row.algorithm}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right ${cellClass(
                            row.avgWaiting,
                            bestMetric(comparison, 'avgWaiting')
                          )}`}
                        >
                          {row.avgWaiting.toFixed(3)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right ${cellClass(
                            row.avgTurnaround,
                            bestMetric(comparison, 'avgTurnaround')
                          )}`}
                        >
                          {row.avgTurnaround.toFixed(3)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right ${cellClass(
                            row.avgExecution,
                            bestMetric(comparison, 'avgExecution')
                          )}`}
                        >
                          {row.avgExecution.toFixed(3)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right ${cellClass(
                            row.avgResponse,
                            bestMetric(comparison, 'avgResponse')
                          )}`}
                        >
                          {row.avgResponse.toFixed(3)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right ${cellClass(
                            row.makespan,
                            bestMetric(comparison, 'makespan')
                          )}`}
                        >
                          {row.makespan.toFixed(3)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right ${cellClass(
                            row.utilization,
                            bestMetric(comparison, 'utilization', true)
                          )}`}
                        >
                          {row.utilization.toFixed(2)}%
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right ${cellClass(
                            row.totalCost,
                            bestMetric(comparison, 'totalCost')
                          )}`}
                        >
                          {row.totalCost.toFixed(2)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right ${cellClass(
                            row.fairness,
                            bestMetric(comparison, 'fairness', true)
                          )}`}
                        >
                          {row.fairness.toFixed(4)}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right ${cellClass(
                            row.avgTurnaroundHigh,
                            bestMetric(comparison, 'avgTurnaroundHigh')
                          )}`}
                        >
                          {row.avgTurnaroundHigh !== null ? row.avgTurnaroundHigh.toFixed(3) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 8-Metric Comparison Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {metricPanels.map((panel) => {
              const chartData = comparison.map((r) => ({
                name: r.algorithm === 'Round Robin' ? 'RR' : r.algorithm,
                fullName: r.algorithm,
                value: Number(r[panel.key].toFixed(3)),
              }));

              return (
                <div
                  key={panel.key}
                  className="bg-slate-900 border border-slate-800 rounded-lg p-4"
                >
                  <div className="flex items-baseline justify-between mb-3">
                    <h4 className="text-xs font-semibold text-white">{panel.label}</h4>
                    <span className="text-[11px] text-slate-500">{panel.unit}</span>
                  </div>
                  <div className="h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 4, right: 6, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#242832" vertical={false} />
                        <XAxis
                          dataKey="name"
                          stroke="#64748b"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                        <Tooltip
                          cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                          contentStyle={{
                            backgroundColor: '#111317',
                            borderColor: '#252932',
                            borderRadius: '6px',
                            fontSize: '12px',
                          }}
                          formatter={(v) => [typeof v === 'number' ? v.toFixed(3) : String(v ?? ''), panel.label]}
                        />
                        <Bar dataKey="value" radius={[3, 3, 0, 0]} maxBarSize={32}>
                          {chartData.map((entry) => (
                            <Cell
                              key={entry.fullName}
                              fill={ALG_COLORS[entry.fullName] ?? '#64748b'}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            })}
          </div>

          {/* VM Busy Time per Algorithm */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-white">VM Busy Time Distribution (M1–M{vms.m})</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Per-node busy time across heterogeneous VM speeds ({vms.Speed.join(', ')}) and cost rates ({vms.Rate.join(', ')})
              </p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={vmBusyData} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#242832" vertical={false} />
                  <XAxis dataKey="vm" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                    contentStyle={{
                      backgroundColor: '#111317',
                      borderColor: '#252932',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="FCFS" fill={ALG_COLORS.FCFS} radius={[2, 2, 0, 0]} />
                  <Bar dataKey="SJF" fill={ALG_COLORS.SJF} radius={[2, 2, 0, 0]} />
                  <Bar dataKey="Round Robin" fill={ALG_COLORS['Round Robin']} radius={[2, 2, 0, 0]} />
                  <Bar dataKey="Hybrid" fill={ALG_COLORS.Hybrid} radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Gantt & Task Allocation */}
      {activeTab === 'gantt' && (
        <div className="space-y-6">
          <GanttPanel
            result={rHybrid}
            tasks={tasks}
            vmCount={vms.m}
            title="Execution Gantt — Hybrid (HCF + SJF + RR)"
          />

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Baseline Comparison Timeline</span>
              <div className="inline-flex border border-slate-800 rounded-md overflow-hidden bg-slate-900">
                {(['SJF', 'FCFS', 'Round Robin'] as const).map((alg) => (
                  <button
                    key={alg}
                    onClick={() => setGanttCompareAlg(alg)}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${
                      ganttCompareAlg === alg
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {alg}
                  </button>
                ))}
              </div>
            </div>

            <GanttPanel
              result={secondaryGanttResult}
              tasks={tasks}
              vmCount={vms.m}
              title={`Execution Gantt — ${ganttCompareAlg}`}
            />
          </div>

          {/* Hybrid Task Allocation Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">Hybrid Task Allocation Sequence</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Dispatch sequence ordered by HCF tier then shortest execution length
                </p>
              </div>
              <button
                onClick={() =>
                  downloadCSVFile('Hybrid_Task_Allocation.csv', allocationToCSV(allocationRows))
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-md text-xs font-medium transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-slate-400" />
                Export Allocation CSV
              </button>
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-slate-950 border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2.5 px-4">Seq</th>
                    <th className="py-2.5 px-3">Task</th>
                    <th className="py-2.5 px-3 text-right">Work (ET)</th>
                    <th className="py-2.5 px-3 text-right">Criticality (HCF)</th>
                    <th className="py-2.5 px-3">Assigned VM</th>
                    <th className="py-2.5 px-3 text-right">Start Time</th>
                    <th className="py-2.5 px-3 text-right">Completion</th>
                    <th className="py-2.5 px-4 text-right">Waiting</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono tabular-nums">
                  {allocationRows.map((row) => (
                    <tr key={row.sequence} className="hover:bg-slate-800/40">
                      <td className="py-2 px-4 text-slate-500">{row.sequence}</td>
                      <td className="py-2 px-3 text-white font-semibold">T{row.taskId}</td>
                      <td className="py-2 px-3 text-right text-slate-300">{row.et}</td>
                      <td className="py-2 px-3 text-right">
                        <span className={row.isHighTier ? 'text-red-400 font-semibold' : 'text-slate-400'}>
                          {row.criticality}
                          {row.isHighTier ? ' (High)' : ''}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-blue-400">M{row.vmId}</td>
                      <td className="py-2 px-3 text-right text-slate-300">
                        {row.startTime.toFixed(2)}
                      </td>
                      <td className="py-2 px-3 text-right text-slate-200">
                        {row.completionTime.toFixed(2)}
                      </td>
                      <td className="py-2 px-4 text-right text-slate-400">
                        {row.waitingTime.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Ablation & Tradeoff */}
      {activeTab === 'ablation' && (
        <div className="space-y-6">
          {/* Ablation Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">Component Ablation Study</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Isolates the marginal impact of HCF tiering, Round Robin slicing, cost-awareness, and VM priority weighting
                </p>
              </div>
              <button
                onClick={() =>
                  downloadCSVFile('Ablation_Results.csv', resultsToCSV(ablationResults))
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-md text-xs font-medium transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-slate-400" />
                Export Ablation CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-medium">
                    <th className="py-2.5 px-4">Variant</th>
                    <th className="py-2.5 px-3 text-right">Avg Wait</th>
                    <th className="py-2.5 px-3 text-right">Avg Turnaround</th>
                    <th className="py-2.5 px-3 text-right">Makespan</th>
                    <th className="py-2.5 px-3 text-right">Utilization</th>
                    <th className="py-2.5 px-3 text-right">Total Cost</th>
                    <th className="py-2.5 px-3 text-right">Fairness</th>
                    <th className="py-2.5 px-4 text-right">High-Tier TA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono tabular-nums">
                  {ablationResults.map((row, idx) => (
                    <tr
                      key={row.algorithm}
                      className={idx === ablationResults.length - 1 ? 'bg-blue-600/5' : 'hover:bg-slate-800/40'}
                    >
                      <td className="py-2.5 px-4 font-sans font-medium text-white">
                        {row.algorithm}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">
                        {row.avgWaiting.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">
                        {row.avgTurnaround.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">
                        {row.makespan.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">
                        {row.utilization.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">
                        {row.totalCost.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">
                        {row.fairness.toFixed(4)}
                      </td>
                      <td className="py-2.5 px-4 text-right text-slate-300">
                        {row.avgTurnaroundHigh !== null ? row.avgTurnaroundHigh.toFixed(3) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 4-Panel Ablation Charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {(
              [
                { key: 'avgWaiting', title: 'Avg Waiting' },
                { key: 'makespan', title: 'Makespan' },
                { key: 'totalCost', title: 'Total Cost' },
                { key: 'avgTurnaroundHigh', title: 'High-Tier Turnaround' },
              ] as const
            ).map((panel) => {
              const data = ablationResults.map((r, i) => ({
                short: ['Base', '-HCF', '-RR', '-Cost', 'Full'][i],
                full: r.algorithm,
                value: Number(((r[panel.key] ?? 0) as number).toFixed(3)),
              }));
              return (
                <div key={panel.key} className="bg-slate-900 border border-slate-800 rounded-lg p-4">
                  <h4 className="text-xs font-semibold text-white mb-3">{panel.title}</h4>
                  <div className="h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data} margin={{ top: 4, right: 6, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#242832" vertical={false} />
                        <XAxis dataKey="short" stroke="#64748b" fontSize={11} tickLine={false} />
                        <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                        <Tooltip
                          cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                          contentStyle={{
                            backgroundColor: '#111317',
                            borderColor: '#252932',
                            borderRadius: '6px',
                            fontSize: '12px',
                          }}
                          labelFormatter={(_, payload) => payload?.[0]?.payload?.full ?? ''}
                        />
                        <Bar dataKey="value" radius={[3, 3, 0, 0]} maxBarSize={28}>
                          {data.map((entry, idx) => (
                            <Cell
                              key={entry.short}
                              fill={idx === data.length - 1 ? '#2563eb' : '#475569'}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Time vs Cost Tradeoff Sweep */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
              <div className="mb-3">
                <h3 className="text-sm font-semibold text-white">Makespan vs Cost Pareto Frontier</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Sweep of wTime from 0.1 to 1.0 (wCost = 1 &minus; wTime). Active weight marked in blue.
                </p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 16, left: -6, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#242832" />
                    <XAxis
                      type="number"
                      dataKey="totalCost"
                      name="Total Cost"
                      stroke="#64748b"
                      fontSize={11}
                      domain={['auto', 'auto']}
                      label={{ value: 'Total Cost', position: 'insideBottom', offset: -4, fill: '#64748b', fontSize: 11 }}
                    />
                    <YAxis
                      type="number"
                      dataKey="makespan"
                      name="Makespan"
                      stroke="#64748b"
                      fontSize={11}
                      domain={['auto', 'auto']}
                    />
                    <ZAxis range={[50, 50]} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#111317',
                        borderColor: '#252932',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                      formatter={(val, name) => [
                        typeof val === 'number' ? val.toFixed(2) : String(val ?? ''),
                        String(name ?? ''),
                      ]}
                      labelFormatter={(_, payload) => {
                        const pt = payload?.[0]?.payload;
                        return pt ? `wTime = ${pt.wTime.toFixed(1)}, wCost = ${pt.wCost.toFixed(1)}` : '';
                      }}
                    />
                    <Scatter
                      name="Tradeoff Sweep"
                      data={tradeoffPoints}
                      fill="#94a3b8"
                      line={{ stroke: '#475569', strokeWidth: 1.5 }}
                    />
                    {activeTradeoffPoint && (
                      <ReferenceDot
                        x={activeTradeoffPoint.totalCost}
                        y={activeTradeoffPoint.makespan}
                        r={6}
                        fill="#2563eb"
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                    )}
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
              <div className="mb-3">
                <h3 className="text-sm font-semibold text-white">Average Waiting Time vs wTime</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Sensitivity of average queue wait to finish-time prioritization weight
                </p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={tradeoffPoints} margin={{ top: 10, right: 16, left: -10, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#242832" vertical={false} />
                    <XAxis
                      dataKey="wTime"
                      stroke="#64748b"
                      fontSize={11}
                      label={{ value: 'wTime', position: 'insideBottom', offset: -4, fill: '#64748b', fontSize: 11 }}
                    />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#111317',
                        borderColor: '#252932',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="avgWaiting"
                      name="Avg Waiting"
                      stroke="#2563eb"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#2563eb' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Scalability & Workload Editor */}
      {activeTab === 'scalability' && (
        <div className="space-y-6">
          {/* Scalability Header & Seed Selector */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Multi-Seed Scalability Benchmark (20, 50, 100, 200 Tasks)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Random workloads with ET &isin; [4..12] and HCF &isin; [1..5] averaged across {scalabilitySeeds} deterministic seeds
                </p>
              </div>
              <div className="inline-flex items-center gap-2 text-xs">
                <span className="text-slate-400">Seeds:</span>
                {[10, 30].map((n) => (
                  <button
                    key={n}
                    onClick={() => setScalabilitySeeds(n)}
                    className={`px-2.5 py-1 rounded-md border font-mono tabular-nums transition-colors ${
                      scalabilitySeeds === n
                        ? 'bg-slate-800 border-slate-700 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {(
                [
                  { key: 'avgWaiting', title: 'Average Waiting Time' },
                  { key: 'makespan', title: 'Makespan' },
                  { key: 'totalCost', title: 'Total Cost' },
                ] as const
              ).map((panel) => {
                const chartRows = scalabilityData.map((pt) => ({
                  tasks: pt.taskCount,
                  FCFS: pt.FCFS[panel.key],
                  SJF: pt.SJF[panel.key],
                  'Round Robin': pt.RR[panel.key],
                  Hybrid: pt.Hybrid[panel.key],
                }));
                return (
                  <div
                    key={panel.key}
                    className="bg-slate-950 border border-slate-800 rounded-md p-3"
                  >
                    <h4 className="text-xs font-semibold text-slate-200 mb-2">{panel.title}</h4>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartRows} margin={{ top: 6, right: 8, left: -14, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#242832" vertical={false} />
                          <XAxis dataKey="tasks" stroke="#64748b" fontSize={11} />
                          <YAxis stroke="#64748b" fontSize={10} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#111317',
                              borderColor: '#252932',
                              borderRadius: '6px',
                              fontSize: '12px',
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                          <Line type="monotone" dataKey="FCFS" stroke={ALG_COLORS.FCFS} strokeWidth={1.75} dot={{ r: 3 }} />
                          <Line type="monotone" dataKey="SJF" stroke={ALG_COLORS.SJF} strokeWidth={1.75} dot={{ r: 3 }} />
                          <Line type="monotone" dataKey="Round Robin" stroke={ALG_COLORS['Round Robin']} strokeWidth={1.75} dot={{ r: 3 }} />
                          <Line type="monotone" dataKey="Hybrid" stroke={ALG_COLORS.Hybrid} strokeWidth={2.25} dot={{ r: 3.5 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Workload & Cluster Editors */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Task Editor */}
            <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white">Task Workload ({tasks.ET.length})</h3>
                  <p className="text-xs text-slate-400">Edit execution length (ET) and criticality (HCF 1–5)</p>
                </div>
                <button
                  onClick={addTaskRow}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-md text-xs font-medium transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Task
                </button>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-950 border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="py-2 px-4">Task</th>
                      <th className="py-2 px-3">ET (work)</th>
                      <th className="py-2 px-3">HCF (1–5)</th>
                      <th className="py-2 px-3">Tier</th>
                      <th className="py-2 px-4 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 font-mono tabular-nums">
                    {tasks.ET.map((et, i) => {
                      const high = tasks.HCF[i] >= tasks.hcfThreshold;
                      return (
                        <tr key={i} className="hover:bg-slate-800/30">
                          <td className="py-1.5 px-4 text-white">T{i + 1}</td>
                          <td className="py-1.5 px-3">
                            <input
                              type="number"
                              min={1}
                              max={50}
                              value={et}
                              onChange={(e) => updateTaskField(i, 'ET', Number(e.target.value))}
                              className="w-16 px-2 py-0.5 bg-slate-950 border border-slate-800 rounded text-xs text-white"
                            />
                          </td>
                          <td className="py-1.5 px-3">
                            <input
                              type="number"
                              min={1}
                              max={5}
                              value={tasks.HCF[i]}
                              onChange={(e) => updateTaskField(i, 'HCF', Number(e.target.value))}
                              className="w-14 px-2 py-0.5 bg-slate-950 border border-slate-800 rounded text-xs text-white"
                            />
                          </td>
                          <td className="py-1.5 px-3 font-sans">
                            <span className={high ? 'text-red-400 font-medium' : 'text-slate-400'}>
                              {high ? 'High' : 'Standard'}
                            </span>
                          </td>
                          <td className="py-1.5 px-4 text-right">
                            <button
                              onClick={() => removeTaskRow(i)}
                              disabled={tasks.ET.length <= 2}
                              className="p-1 text-slate-500 hover:text-red-400 disabled:opacity-30"
                              title="Remove task"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* VM Cluster Editor */}
            <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800">
                <h3 className="text-sm font-semibold text-white">Heterogeneous VM Fleet (M1–M{vms.m})</h3>
                <p className="text-xs text-slate-400">
                  Priority = S + U + F; faster nodes carry higher unit cost rate
                </p>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-950 border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="py-2 px-4">VM</th>
                      <th className="py-2 px-2">Speed</th>
                      <th className="py-2 px-2">Rate</th>
                      <th className="py-2 px-2">S</th>
                      <th className="py-2 px-2">U</th>
                      <th className="py-2 px-2">F</th>
                      <th className="py-2 px-4 text-right">Priority</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 font-mono tabular-nums">
                    {vms.Speed.map((_, i) => (
                      <tr key={i} className="hover:bg-slate-800/30">
                        <td className="py-1.5 px-4 text-white">M{i + 1}</td>
                        {(['Speed', 'Rate', 'S', 'U', 'F'] as const).map((field) => (
                          <td key={field} className="py-1.5 px-2">
                            <input
                              type="number"
                              min={1}
                              max={field === 'Rate' ? 50 : 10}
                              value={vms[field][i]}
                              onChange={(e) => updateVmField(i, field, Number(e.target.value))}
                              className="w-12 px-1.5 py-0.5 bg-slate-950 border border-slate-800 rounded text-xs text-white"
                            />
                          </td>
                        ))}
                        <td className="py-1.5 px-4 text-right text-slate-200 font-semibold">
                          {vms.Priority[i]}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MATLAB Source Viewer Modal */}
      {showMatlabSource && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-white">OptiSchedX.m — Reference MATLAB Implementation</h3>
                <p className="text-xs text-slate-400 font-mono">{MATLAB_ASSET_URL}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-md text-xs font-medium"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <a
                  href={MATLAB_ASSET_URL}
                  download="OptiSchedX.m"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .m
                </a>
                <button
                  onClick={() => setShowMatlabSource(false)}
                  className="p-1 text-slate-400 hover:text-white"
                  aria-label="Close source viewer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-950 p-4">
              {loadingCode ? (
                <p className="text-xs text-slate-400 font-mono">Loading MATLAB script...</p>
              ) : (
                <pre className="text-xs font-mono text-slate-300 leading-relaxed whitespace-pre">
                  {matlabCode}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export type AlgorithmKey = 'FCFS' | 'SJF' | 'RR' | 'Hybrid';

export interface HybridOptions {
  useHCF: boolean;
  useRR: boolean;
  wTime: number;
  wCost: number;
  alpha: number;
  quantum: number;
}

export interface TaskWorkload {
  ET: number[];
  AT: number[];
  HCF: number[];
  hcfThreshold: number;
}

export interface VMCluster {
  Speed: number[];
  Rate: number[];
  S: number[];
  U: number[];
  F: number[];
  Priority: number[];
  m: number;
}

export interface GanttSegment {
  taskIndex: number;
  taskId: number;
  vmIndex: number;
  vmId: number;
  start: number;
  end: number;
  hcf: number;
  isHighTier: boolean;
}

export interface AllocationRow {
  sequence: number;
  taskId: number;
  et: number;
  criticality: number;
  isHighTier: boolean;
  vmId: number;
  startTime: number;
  completionTime: number;
  executionTime: number;
  waitingTime: number;
}

export interface ScheduleResult {
  algorithm: string;
  avgWaiting: number;
  avgTurnaround: number;
  avgExecution: number;
  avgResponse: number;
  makespan: number;
  utilization: number;
  totalCost: number;
  fairness: number;
  avgTurnaroundHigh: number | null;
  order: number[];
  vmAssigned: number[];
  startTime: number[];
  completionTime: number[];
  seg: GanttSegment[];
  busy: number[];
}

export interface TradeoffPoint {
  wTime: number;
  wCost: number;
  makespan: number;
  totalCost: number;
  avgWaiting: number;
  utilization: number;
}

export interface ScalabilityPoint {
  taskCount: number;
  FCFS: { avgWaiting: number; makespan: number; totalCost: number };
  SJF: { avgWaiting: number; makespan: number; totalCost: number };
  RR: { avgWaiting: number; makespan: number; totalCost: number };
  Hybrid: { avgWaiting: number; makespan: number; totalCost: number };
}

export const DEFAULT_ET = [8, 6, 4, 8, 10, 6, 8, 4, 10, 6, 12, 8, 4, 6, 10, 8, 4, 12, 6, 10];
export const DEFAULT_HCF = [3, 5, 2, 4, 1, 5, 3, 2, 4, 1, 5, 3, 2, 4, 1, 5, 2, 3, 4, 1];

export const DEFAULT_VM_SPEED = [3, 3, 2, 2, 2, 2, 1, 1, 1, 1];
export const DEFAULT_VM_RATE = [9, 9, 5, 5, 5, 5, 2, 2, 2, 2];
export const DEFAULT_VM_S = [5, 5, 4, 5, 4, 4, 3, 3, 3, 2];
export const DEFAULT_VM_U = [5, 4, 5, 4, 4, 4, 4, 3, 3, 3];
export const DEFAULT_VM_F = [5, 5, 4, 4, 4, 3, 3, 3, 2, 2];

export function defaultOpts(): HybridOptions {
  return {
    useHCF: true,
    useRR: true,
    wTime: 0.6,
    wCost: 0.4,
    alpha: 0.3,
    quantum: 2,
  };
}

export function makeTasks(ET: number[], HCF: number[], hcfThreshold = 4): TaskWorkload {
  return {
    ET: [...ET],
    AT: new Array(ET.length).fill(0),
    HCF: [...HCF],
    hcfThreshold,
  };
}

export function defaultTasks(hcfThreshold = 4): TaskWorkload {
  return makeTasks(DEFAULT_ET, DEFAULT_HCF, hcfThreshold);
}

export function makeVMCluster(
  Speed: number[],
  Rate: number[],
  S: number[],
  U: number[],
  F: number[]
): VMCluster {
  const Priority = Speed.map((_, i) => (S[i] ?? 3) + (U[i] ?? 3) + (F[i] ?? 3));
  return {
    Speed: [...Speed],
    Rate: [...Rate],
    S: [...S],
    U: [...U],
    F: [...F],
    Priority,
    m: Speed.length,
  };
}

export function defaultVMCluster(): VMCluster {
  return makeVMCluster(
    DEFAULT_VM_SPEED,
    DEFAULT_VM_RATE,
    DEFAULT_VM_S,
    DEFAULT_VM_U,
    DEFAULT_VM_F
  );
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function runBlock(
  shortT: number[],
  longT: number[],
  vm: number,
  Speed: number[],
  T: TaskWorkload,
  quantum: number,
  startTime: number[],
  comp: number[],
  seg: GanttSegment[],
  initialTime: number
): number {
  let time = initialTime;
  const vmSpeed = Math.max(Speed[vm], 0.1);
  const safeQuantum = Math.max(quantum, 0.1);

  for (const t of shortT) {
    const dur = T.ET[t] / vmSpeed;
    startTime[t] = time;
    seg.push({
      taskIndex: t,
      taskId: t + 1,
      vmIndex: vm,
      vmId: vm + 1,
      start: time,
      end: time + dur,
      hcf: T.HCF[t],
      isHighTier: T.HCF[t] >= T.hcfThreshold,
    });
    time += dur;
    comp[t] = time;
  }

  const remT = longT.map((t) => T.ET[t] / vmSpeed);
  const first = longT.map(() => true);

  while (remT.some((r) => r > 1e-10)) {
    for (let j = 0; j < longT.length; j++) {
      if (remT[j] <= 1e-10) continue;
      const t = longT[j];
      if (first[j]) {
        startTime[t] = time;
        first[j] = false;
      }
      const slice = Math.min(safeQuantum, remT[j]);
      seg.push({
        taskIndex: t,
        taskId: t + 1,
        vmIndex: vm,
        vmId: vm + 1,
        start: time,
        end: time + slice,
        hcf: T.HCF[t],
        isHighTier: T.HCF[t] >= T.hcfThreshold,
      });
      time += slice;
      remT[j] -= slice;
      if (remT[j] <= 1e-10) {
        comp[t] = time;
      }
    }
  }

  return time;
}

function calculateMetrics(
  algorithm: string,
  T: TaskWorkload,
  V: VMCluster,
  vmAssigned: number[],
  startTime: number[],
  comp: number[],
  seg: GanttSegment[],
  order: number[]
): ScheduleResult {
  const n = T.ET.length;
  const m = V.m;

  const proc = T.ET.map((et, i) => et / Math.max(V.Speed[vmAssigned[i]], 0.1));
  const turnaround = comp.map((c, i) => c - T.AT[i]);
  const waiting = turnaround.map((ta, i) => Math.max(0, ta - proc[i]));
  const response = startTime.map((st, i) => st - T.AT[i]);

  const busy = new Array(m).fill(0);
  for (const s of seg) {
    busy[s.vmIndex] += s.end - s.start;
  }

  const makespan = comp.length > 0 ? Math.max(...comp) : 0;
  const totalBusy = busy.reduce((acc, b) => acc + b, 0);
  const utilization = makespan > 0 && m > 0 ? (100 * totalBusy) / (m * makespan) : 0;

  const totalCost = proc.reduce((acc, p, i) => acc + p * V.Rate[vmAssigned[i]], 0);

  const slowdown = turnaround.map((ta, i) => (proc[i] > 0 ? ta / proc[i] : 1));
  const sumSlow = slowdown.reduce((acc, v) => acc + v, 0);
  const sumSlowSq = slowdown.reduce((acc, v) => acc + v * v, 0);
  const fairness = n > 0 && sumSlowSq > 0 ? (sumSlow * sumSlow) / (n * sumSlowSq) : 1;

  const highTurnarounds: number[] = [];
  for (let i = 0; i < n; i++) {
    if (T.HCF[i] >= T.hcfThreshold) {
      highTurnarounds.push(turnaround[i]);
    }
  }
  const avgTurnaroundHigh = highTurnarounds.length > 0 ? mean(highTurnarounds) : null;

  return {
    algorithm,
    avgWaiting: mean(waiting),
    avgTurnaround: mean(turnaround),
    avgExecution: mean(proc),
    avgResponse: mean(response),
    makespan,
    utilization,
    totalCost,
    fairness,
    avgTurnaroundHigh,
    order,
    vmAssigned,
    startTime,
    completionTime: comp,
    seg,
    busy,
  };
}

/**
 * FCFS / SJF non-preemptive speed-agnostic baseline (matches schedule_basic in OptiSchedX.m)
 */
export function scheduleBasic(
  T: TaskWorkload,
  V: VMCluster,
  method: 'FCFS' | 'SJF'
): ScheduleResult {
  const n = T.ET.length;
  const m = V.m;
  const indices = Array.from({ length: n }, (_, i) => i);
  const order =
    method === 'FCFS'
      ? indices
      : [...indices].sort((a, b) => T.ET[a] - T.ET[b] || a - b);

  const avail = new Array(m).fill(0);
  const startTime = new Array(n).fill(0);
  const comp = new Array(n).fill(0);
  const vmAssigned = new Array(n).fill(0);
  const seg: GanttSegment[] = [];

  for (const t of order) {
    let vm = 0;
    for (let v = 1; v < m; v++) {
      if (avail[v] < avail[vm]) {
        vm = v;
      }
    }
    const dur = T.ET[t] / Math.max(V.Speed[vm], 0.1);
    startTime[t] = avail[vm];
    comp[t] = startTime[t] + dur;
    vmAssigned[t] = vm;
    seg.push({
      taskIndex: t,
      taskId: t + 1,
      vmIndex: vm,
      vmId: vm + 1,
      start: startTime[t],
      end: comp[t],
      hcf: T.HCF[t],
      isHighTier: T.HCF[t] >= T.hcfThreshold,
    });
    avail[vm] = comp[t];
  }

  return calculateMetrics(method, T, V, vmAssigned, startTime, comp, seg, order);
}

/**
 * Static round-robin VM assignment + Round Robin per VM (matches schedule_rr in OptiSchedX.m)
 */
export function scheduleRR(T: TaskWorkload, V: VMCluster, quantum: number): ScheduleResult {
  const n = T.ET.length;
  const m = V.m;
  const vmAssigned = Array.from({ length: n }, (_, i) => i % m);
  const startTime = new Array(n).fill(0);
  const comp = new Array(n).fill(0);
  const seg: GanttSegment[] = [];

  for (let vm = 0; vm < m; vm++) {
    const q: number[] = [];
    for (let i = 0; i < n; i++) {
      if (vmAssigned[i] === vm) q.push(i);
    }
    if (q.length === 0) continue;
    runBlock([], q, vm, V.Speed, T, quantum, startTime, comp, seg, 0);
  }

  const order = Array.from({ length: n }, (_, i) => i);
  return calculateMetrics('Round Robin', T, V, vmAssigned, startTime, comp, seg, order);
}

/**
 * Proposed Hybrid HCF + SJF + RR Speed & Cost-Aware Scheduler (matches schedule_hybrid in OptiSchedX.m)
 */
export function scheduleHybrid(
  T: TaskWorkload,
  V: VMCluster,
  opts: HybridOptions,
  label = 'Hybrid'
): ScheduleResult {
  const n = T.ET.length;
  const m = V.m;
  const maxPriority = Math.max(...V.Priority, 1);
  const normP = V.Priority.map((p) => p / maxPriority);

  const indices = Array.from({ length: n }, (_, i) => i);
  const order = opts.useHCF
    ? [...indices].sort((a, b) => {
        const highA = T.HCF[a] >= T.hcfThreshold ? 1 : 0;
        const highB = T.HCF[b] >= T.hcfThreshold ? 1 : 0;
        if (highB !== highA) return highB - highA;
        if (T.ET[a] !== T.ET[b]) return T.ET[a] - T.ET[b];
        return a - b;
      })
    : [...indices].sort((a, b) => T.ET[a] - T.ET[b] || a - b);

  // Step 3: VM assignment using weighted normalized finish time & cost * VM-priority factor
  const vmLoad = new Array(m).fill(0);
  const vmAssigned = new Array(n).fill(0);

  for (const t of order) {
    const proc = V.Speed.map((sp) => T.ET[t] / Math.max(sp, 0.1));
    const finish = proc.map((p, v) => vmLoad[v] + p);
    const cost = proc.map((p, v) => p * V.Rate[v]);
    const maxFinish = Math.max(...finish, 1e-9);
    const maxCost = Math.max(...cost, 1e-9);

    let bestVm = 0;
    let bestScore = Infinity;
    for (let v = 0; v < m; v++) {
      const score =
        (opts.wTime * (finish[v] / maxFinish) + opts.wCost * (cost[v] / maxCost)) *
        (1 + opts.alpha * (1 - normP[v]));
      if (score < bestScore) {
        bestScore = score;
        bestVm = v;
      }
    }
    vmAssigned[t] = bestVm;
    vmLoad[bestVm] += proc[bestVm];
  }

  // Step 4: per-VM execution (tier blocks -> short non-preemptive, long Round Robin)
  const medET = median(T.ET);
  const startTime = new Array(n).fill(0);
  const comp = new Array(n).fill(0);
  const seg: GanttSegment[] = [];

  for (let vm = 0; vm < m; vm++) {
    const q = order.filter((t) => vmAssigned[t] === vm);
    if (q.length === 0) continue;

    const blocks = opts.useHCF
      ? [
          q.filter((t) => T.HCF[t] >= T.hcfThreshold),
          q.filter((t) => T.HCF[t] < T.hcfThreshold),
        ]
      : [q];

    let time = 0;
    for (const blk of blocks) {
      if (blk.length === 0) continue;
      const shortT = opts.useRR ? blk.filter((t) => T.ET[t] <= medET) : blk;
      const longT = opts.useRR ? blk.filter((t) => T.ET[t] > medET) : [];
      time = runBlock(shortT, longT, vm, V.Speed, T, opts.quantum, startTime, comp, seg, time);
    }
  }

  return calculateMetrics(label, T, V, vmAssigned, startTime, comp, seg, order);
}

export function runMainComparison(
  T: TaskWorkload,
  V: VMCluster,
  opts: HybridOptions
): ScheduleResult[] {
  return [
    scheduleBasic(T, V, 'FCFS'),
    scheduleBasic(T, V, 'SJF'),
    scheduleRR(T, V, opts.quantum),
    scheduleHybrid(T, V, opts, 'Hybrid'),
  ];
}

export function buildAllocationRows(
  result: ScheduleResult,
  T: TaskWorkload,
  V: VMCluster
): AllocationRow[] {
  return result.order.map((t, idx) => {
    const vmIdx = result.vmAssigned[t];
    const exec = T.ET[t] / Math.max(V.Speed[vmIdx], 0.1);
    const turnaround = result.completionTime[t] - T.AT[t];
    return {
      sequence: idx + 1,
      taskId: t + 1,
      et: T.ET[t],
      criticality: T.HCF[t],
      isHighTier: T.HCF[t] >= T.hcfThreshold,
      vmId: vmIdx + 1,
      startTime: result.startTime[t],
      completionTime: result.completionTime[t],
      executionTime: exec,
      waitingTime: Math.max(0, turnaround - exec),
    };
  });
}

export function runAblationStudy(
  T: TaskWorkload,
  V: VMCluster,
  baseOpts: HybridOptions
): ScheduleResult[] {
  const oA: HybridOptions = {
    ...defaultOpts(),
    quantum: baseOpts.quantum,
    useHCF: false,
    useRR: false,
    alpha: 0,
    wTime: 1,
    wCost: 0,
  };
  const oB: HybridOptions = {
    ...baseOpts,
    useHCF: false,
  };
  const oC: HybridOptions = {
    ...baseOpts,
    useRR: false,
  };
  const oD: HybridOptions = {
    ...baseOpts,
    wTime: 1,
    wCost: 0,
  };
  const oE: HybridOptions = {
    ...baseOpts,
  };

  return [
    scheduleHybrid(T, V, oA, 'SJF + EFT (baseline)'),
    scheduleHybrid(T, V, oB, 'Hybrid - HCF'),
    scheduleHybrid(T, V, oC, 'Hybrid - RR'),
    scheduleHybrid(T, V, oD, 'Hybrid - Cost'),
    scheduleHybrid(T, V, oE, 'Hybrid (full)'),
  ];
}

export function runTimeCostTradeoff(
  T: TaskWorkload,
  V: VMCluster,
  baseOpts: HybridOptions
): TradeoffPoint[] {
  const points: TradeoffPoint[] = [];
  for (let i = 1; i <= 10; i++) {
    const wTime = Number((i * 0.1).toFixed(1));
    const wCost = Number((1 - wTime).toFixed(1));
    const r = scheduleHybrid(T, V, { ...baseOpts, wTime, wCost });
    points.push({
      wTime,
      wCost,
      makespan: Number(r.makespan.toFixed(3)),
      totalCost: Number(r.totalCost.toFixed(2)),
      avgWaiting: Number(r.avgWaiting.toFixed(3)),
      utilization: Number(r.utilization.toFixed(2)),
    });
  }
  return points;
}

// Fast deterministic PRNG (Mulberry32) for reproducible multi-seed scalability studies
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateRandomWorkload(
  n: number,
  seed: number,
  hcfThreshold = 4
): TaskWorkload {
  const rand = mulberry32(seed);
  const ET: number[] = [];
  const HCF: number[] = [];
  for (let i = 0; i < n; i++) {
    ET.push(Math.floor(rand() * 9) + 4); // [4..12]
    HCF.push(Math.floor(rand() * 5) + 1); // [1..5]
  }
  return makeTasks(ET, HCF, hcfThreshold);
}

export function runScalabilityStudy(
  V: VMCluster,
  opts: HybridOptions,
  sizes: number[] = [20, 50, 100, 200],
  nSeeds = 30,
  hcfThreshold = 4
): ScalabilityPoint[] {
  return sizes.map((taskCount) => {
    const sums = {
      FCFS: { avgWaiting: 0, makespan: 0, totalCost: 0 },
      SJF: { avgWaiting: 0, makespan: 0, totalCost: 0 },
      RR: { avgWaiting: 0, makespan: 0, totalCost: 0 },
      Hybrid: { avgWaiting: 0, makespan: 0, totalCost: 0 },
    };

    for (let s = 1; s <= nSeeds; s++) {
      const Ts = generateRandomWorkload(taskCount, s * 1009 + taskCount, hcfThreshold);
      const rFcfs = scheduleBasic(Ts, V, 'FCFS');
      const rSjf = scheduleBasic(Ts, V, 'SJF');
      const rRr = scheduleRR(Ts, V, opts.quantum);
      const rHyb = scheduleHybrid(Ts, V, opts);

      sums.FCFS.avgWaiting += rFcfs.avgWaiting;
      sums.FCFS.makespan += rFcfs.makespan;
      sums.FCFS.totalCost += rfads.totalCost;

      sums.SJF.avgWaiting += rSjf.avgWaiting;
      sums.SJF.makespan += rSjf.makespan;
      sums.SJF.totalCost += rSjf.totalCost;

      sums.RR.avgWaiting += rRr.avgWaiting;
      sums.RR.makespan += rRr.makespan;
      sums.RR.totalCost += rRr.totalCost;

      sums.Hybrid.avgWaiting += rHyb.avgWaiting;
      sums.Hybrid.makespan += rHyb.makespan;
      sums.Hybrid.totalCost += rHyb.totalCost;
    }

    const avg = (obj: { avgWaiting: number; makespan: number; totalCost: number }) => ({
      avgWaiting: Number((obj.avgWaiting / nSeeds).toFixed(3)),
      makespan: Number((obj.makespan / nSeeds).toFixed(3)),
      totalCost: Number((obj.totalCost / nSeeds).toFixed(2)),
    });

    return {
      taskCount,
      FCFS: avg(sums.FCFS),
      SJF: avg(sums.SJF),
      RR: avg(sums.RR),
      Hybrid: avg(sums.Hybrid),
    };
  });
}

export function resultsToCSV(results: ScheduleResult[]): string {
  const header =
    'Algorithm,AvgWaiting,AvgTurnaround,AvgExecution,AvgResponse,Makespan,Utilization,TotalCost,Fairness,HighTierTurnaround';
  const rows = results.map((r) =>
    [
      `"${r.algorithm}"`,
      r.avgWaiting.toFixed(4),
      r.avgTurnaround.toFixed(4),
      r.avgExecution.toFixed(4),
      r.avgResponse.toFixed(4),
      r.makespan.toFixed(4),
      r.utilization.toFixed(2),
      r.totalCost.toFixed(2),
      r.fairness.toFixed(4),
      r.avgTurnaroundHigh !== null ? r.avgTurnaroundHigh.toFixed(4) : 'NaN',
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

export function allocationToCSV(rows: AllocationRow[]): string {
  const header = 'Sequence,Task,Criticality,VM,StartTime,CompletionTime';
  const body = rows.map((r) =>
    [
      r.sequence,
      r.taskId,
      r.criticality,
      r.vmId,
      r.startTime.toFixed(4),
      r.completionTime.toFixed(4),
    ].join(',')
  );
  return [header, ...body].join('\n');
}

export function downloadCSVFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

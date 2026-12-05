import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { VM } from '../types';

interface HeatmapCardProps {
  vms: VM[];
}

export const HeatmapCard: React.FC<HeatmapCardProps> = ({ vms }) => {
  const navigate = useNavigate();
  const [metricMode, setMetricMode] = useState<'cpu' | 'ram' | 'storage' | 'combined'>('cpu');
  const [viewType, setViewType] = useState<'grid' | 'hourly'>('grid');

  const getMetricValue = (vm: VM) => {
    switch (metricMode) {
      case 'cpu':
        return vm.cpuUsage;
      case 'ram':
        return vm.ramUsage;
      case 'storage':
        return vm.storageUsage;
      case 'combined':
        return Math.round(vm.cpuUsage * 0.5 + vm.ramUsage * 0.3 + vm.storageUsage * 0.2);
    }
  };

  const getIntensityStyle = (value: number, isStopped?: boolean) => {
    if (isStopped) {
      return {
        bg: 'bg-slate-950 border-slate-800 text-slate-500',
        valueText: 'text-slate-500',
        bar: 'bg-slate-700',
      };
    }
    if (value <= 25) {
      return {
        bg: 'bg-emerald-950/35 border-emerald-900/60 hover:border-emerald-700',
        valueText: 'text-emerald-400',
        bar: 'bg-emerald-500',
      };
    }
    if (value <= 65) {
      return {
        bg: 'bg-blue-950/35 border-blue-900/60 hover:border-blue-700',
        valueText: 'text-blue-400',
        bar: 'bg-blue-500',
      };
    }
    if (value <= 85) {
      return {
        bg: 'bg-amber-950/40 border-amber-900/60 hover:border-amber-700',
        valueText: 'text-amber-400',
        bar: 'bg-amber-500',
      };
    }
    return {
      bg: 'bg-rose-950/45 border-rose-800/80 hover:border-rose-600',
      valueText: 'text-rose-400',
      bar: 'bg-rose-500',
    };
  };

  const getHourlyLoad = (vm: VM, hourIndex: number) => {
    if (vm.status === 'Stopped') return 0;
    const base = vm.cpuUsage;
    const peakFactor = Math.sin((hourIndex / 24) * Math.PI) * 18;
    const wave = Math.sin(hourIndex * 13 + vm.id.length) * 12;
    return Math.max(2, Math.min(99, Math.round(base + peakFactor + wave)));
  };

  const hours = Array.from({ length: 24 }, (_, i) => `${i < 10 ? '0' : ''}${i}:00`);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-sm font-semibold text-white">Resource Utilization Heatmap</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Node load distribution across active compute instances
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-slate-800 rounded-md overflow-hidden bg-slate-950 text-xs">
            <button
              onClick={() => setViewType('grid')}
              className={`px-2.5 py-1 transition-colors font-medium ${
                viewType === 'grid' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Fleet Grid
            </button>
            <button
              onClick={() => setViewType('hourly')}
              className={`px-2.5 py-1 transition-colors font-medium ${
                viewType === 'hourly' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              24h Matrix
            </button>
          </div>

          <div className="inline-flex border border-slate-800 rounded-md overflow-hidden bg-slate-950 text-xs">
            {(['cpu', 'ram', 'storage', 'combined'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMetricMode(m)}
                className={`px-2.5 py-1 uppercase transition-colors text-[11px] font-medium ${
                  metricMode === m ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Inline Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
        <span>Load scale ({metricMode.toUpperCase()} %)</span>
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500/70" />
            0–25% Idle
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-blue-500/70" />
            26–65% Nominal
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-500/70" />
            66–85% High
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-rose-500/80" />
            86–100% Critical
          </span>
        </div>
      </div>

      {/* Fleet Tile Grid */}
      {viewType === 'grid' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {vms.map((vm) => {
            const val = getMetricValue(vm);
            const isStopped = vm.status === 'Stopped';
            const style = getIntensityStyle(val, isStopped);

            return (
              <div
                key={vm.id}
                onClick={() => navigate(`/vms/${vm.id}`)}
                className={`p-3 rounded-md border ${style.bg} cursor-pointer transition-colors flex flex-col justify-between space-y-2.5`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono text-xs font-medium text-white block truncate" title={vm.name}>
                      {vm.name}
                    </span>
                    <span className="text-[11px] text-slate-400 block truncate">
                      {vm.provider} &middot; {vm.region.split(' ')[0]}
                    </span>
                  </div>
                  <span className={`text-xs font-mono tabular-nums font-semibold shrink-0 ${style.valueText}`}>
                    {isStopped ? 'OFF' : `${val}%`}
                  </span>
                </div>

                <div className="w-full bg-slate-950 h-1 rounded-xs overflow-hidden">
                  <div
                    className={`h-full ${style.bar}`}
                    style={{ width: `${isStopped ? 0 : val}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                  <span>
                    {vm.vCpuCount}c / {vm.ramGb}G
                  </span>
                  <span className="text-slate-200">₹{vm.hourlyCost}/hr</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 24-Hour Time-Series Matrix */}
      {viewType === 'hourly' && (
        <div className="overflow-x-auto">
          <div className="min-w-[700px] space-y-1 font-mono text-xs">
            <div className="flex items-center text-[10px] text-slate-500 border-b border-slate-800 pb-1.5">
              <div className="w-36 shrink-0 font-sans font-medium">Instance</div>
              <div className="flex-1 grid grid-cols-24 gap-1 text-center">
                {hours.map((h, i) => (
                  <span key={i} className="truncate">
                    {i % 4 === 0 ? h : ''}
                  </span>
                ))}
              </div>
            </div>

            {vms.map((vm) => (
              <div
                key={vm.id}
                onClick={() => navigate(`/vms/${vm.id}`)}
                className="flex items-center hover:bg-slate-800/40 py-1 px-1 rounded cursor-pointer transition-colors"
              >
                <div className="w-36 shrink-0 truncate pr-2 text-slate-200 text-[11px]" title={vm.name}>
                  {vm.name}
                </div>
                <div className="flex-1 grid grid-cols-24 gap-1">
                  {hours.map((_, hIdx) => {
                    const load = getHourlyLoad(vm, hIdx);
                    const isStopped = vm.status === 'Stopped';
                    const cellStyle = getIntensityStyle(load, isStopped);
                    return (
                      <div
                        key={hIdx}
                        title={`${vm.name} @ ${hours[hIdx]}: ${load}%`}
                        className={`h-5 rounded-xs border ${cellStyle.bg}`}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

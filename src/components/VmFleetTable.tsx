import React, { useState } from 'react';
import {
  Search,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Sparkles,
  HardDrive,
  Cpu,
  Layers,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { VmInstance, CloudProvider, OptimizationStatus } from '../types/vm';

interface VmFleetTableProps {
  vms: VmInstance[];
  onSelectVm: (vm: VmInstance) => void;
  onApplyRightsizing: (vmId: string) => void;
  onBatchApplyRightsizing: (vmIds: string[]) => void;
}

export const VmFleetTable: React.FC<VmFleetTableProps> = ({
  vms,
  onSelectVm,
  onApplyRightsizing,
  onBatchApplyRightsizing,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<CloudProvider | 'ALL'>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<OptimizationStatus | 'ALL'>('ALL');
  const [selectedVmIds, setSelectedVmIds] = useState<string[]>([]);
  const [sortField, setSortField] = useState<'monthlyCost' | 'savings' | 'avgCpu30d' | 'name'>('savings');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Filter logic
  const filteredVms = vms.filter((vm) => {
    const matchesSearch =
      vm.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vm.instanceType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vm.workloadType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vm.region.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vm.tags.owner.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesProvider = selectedProvider === 'ALL' || vm.provider === selectedProvider;
    const matchesStatus = selectedStatus === 'ALL' || vm.status === selectedStatus;

    return matchesSearch && matchesProvider && matchesStatus;
  });

  // Sort logic
  const sortedVms = [...filteredVms].sort((a, b) => {
    let valueA = 0;
    let valueB = 0;

    if (sortField === 'monthlyCost') {
      valueA = a.monthlyCost;
      valueB = b.monthlyCost;
    } else if (sortField === 'savings') {
      valueA = a.recommendation?.monthlySavings || 0;
      valueB = b.recommendation?.monthlySavings || 0;
    } else if (sortField === 'avgCpu30d') {
      valueA = a.avgCpu30d;
      valueB = b.avgCpu30d;
    } else {
      return sortOrder === 'asc'
        ? a.name.localeCompare(b.name)
        : b.name.localeCompare(a.name);
    }

    return sortOrder === 'asc' ? valueA - valueB : valueB - valueA;
  });

  const toggleSelectAll = () => {
    if (selectedVmIds.length === filteredVms.length) {
      setSelectedVmIds([]);
    } else {
      setSelectedVmIds(filteredVms.map((v) => v.id));
    }
  };

  const toggleSelectVm = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedVmIds.includes(id)) {
      setSelectedVmIds(selectedVmIds.filter((item) => item !== id));
    } else {
      setSelectedVmIds([...selectedVmIds, id]);
    }
  };

  const handleSort = (field: 'monthlyCost' | 'savings' | 'avgCpu30d' | 'name') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const getStatusBadge = (status: OptimizationStatus, isApplied?: boolean) => {
    if (isApplied) {
      return (
        <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-medium">
          <CheckCircle2 className="w-3.5 h-3.5" /> Rightsized
        </span>
      );
    }

    switch (status) {
      case 'overprovisioned':
        return <span className="text-xs text-amber-400 font-medium">Overprovisioned</span>;
      case 'underprovisioned':
        return <span className="text-xs text-rose-400 font-medium font-semibold">Underprovisioned</span>;
      case 'idle':
        return <span className="text-xs text-slate-400 font-medium">Idle Node</span>;
      case 'unattached_storage':
        return <span className="text-xs text-orange-400 font-medium">Orphan Storage</span>;
      case 'optimal':
        return <span className="text-xs text-emerald-400 font-medium">Optimal</span>;
    }
  };

  const getProviderBadge = (provider: CloudProvider) => {
    switch (provider) {
      case 'AWS':
        return <span className="text-amber-400 font-semibold font-mono text-xs">AWS</span>;
      case 'GCP':
        return <span className="text-cyan-400 font-semibold font-mono text-xs">GCP</span>;
      case 'Azure':
        return <span className="text-blue-400 font-semibold font-mono text-xs">AZURE</span>;
      default:
        return <span className="text-slate-400 font-semibold font-mono text-xs">LOCAL</span>;
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
      {/* Controls Bar */}
      <div className="p-4 border-b border-slate-800 flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search VMs by name, instance type, owner, workload..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Provider Filter */}
          <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800">
            {(['ALL', 'AWS', 'GCP', 'Azure'] as const).map((prov) => (
              <button
                key={prov}
                onClick={() => setSelectedProvider(prov)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  selectedProvider === prov
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {prov}
              </button>
            ))}
          </div>

          {/* Status Segmented Filters */}
          <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800">
            {(
              [
                { label: 'All', value: 'ALL' },
                { label: 'Overprovisioned', value: 'overprovisioned' },
                { label: 'Underprovisioned', value: 'underprovisioned' },
                { label: 'Idle', value: 'idle' },
                { label: 'Storage Waste', value: 'unattached_storage' },
              ] as const
            ).map((st) => (
              <button
                key={st.value}
                onClick={() => setSelectedStatus(st.value)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  selectedStatus === st.value
                    ? 'bg-slate-800 text-slate-100 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Batch Action Bar if selected */}
      {selectedVmIds.length > 0 && (
        <div className="bg-indigo-950/80 border-b border-indigo-800 px-4 py-2.5 flex items-center justify-between text-xs text-indigo-200">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">{selectedVmIds.length} VMs selected</span>
            <span>·</span>
            <span>
              Total Selected Potential Savings:{' '}
              <strong className="text-emerald-300 font-mono">
                $
                {vms
                  .filter((v) => selectedVmIds.includes(v.id))
                  .reduce((sum, v) => sum + (v.recommendation?.monthlySavings || 0), 0)
                  .toFixed(2)}
                /mo
              </strong>
            </span>
          </div>

          <button
            onClick={() => {
              onBatchApplyRightsizing(selectedVmIds);
              setSelectedVmIds([]);
            }}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Rightsize Selected ({selectedVmIds.length})</span>
          </button>
        </div>
      )}

      {/* Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950/80 text-slate-400 font-medium uppercase tracking-wider border-b border-slate-800">
            <tr>
              <th className="p-3.5 w-10 text-center">
                <input
                  type="checkbox"
                  checked={selectedVmIds.length === filteredVms.length && filteredVms.length > 0}
                  onChange={toggleSelectAll}
                  className="rounded border-slate-700 text-indigo-600 focus:ring-0 bg-slate-900"
                />
              </th>
              <th
                onClick={() => handleSort('name')}
                className="p-3.5 cursor-pointer hover:text-slate-200 transition-colors"
              >
                <div className="flex items-center gap-1">
                  <span>Instance / Workload</span>
                  {sortField === 'name' && (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </th>
              <th className="p-3.5">Provider & Spec</th>
              <th
                onClick={() => handleSort('avgCpu30d')}
                className="p-3.5 cursor-pointer hover:text-slate-200 transition-colors"
              >
                <div className="flex items-center gap-1">
                  <span>30d Avg CPU / RAM</span>
                  {sortField === 'avgCpu30d' && (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </th>
              <th className="p-3.5">Optimization Target</th>
              <th
                onClick={() => handleSort('monthlyCost')}
                className="p-3.5 text-right cursor-pointer hover:text-slate-200 transition-colors"
              >
                <div className="flex items-center justify-end gap-1">
                  <span>Monthly Spend</span>
                  {sortField === 'monthlyCost' && (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </th>
              <th
                onClick={() => handleSort('savings')}
                className="p-3.5 text-right cursor-pointer hover:text-slate-200 transition-colors"
              >
                <div className="flex items-center justify-end gap-1">
                  <span>Potential Savings</span>
                  {sortField === 'savings' && (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </div>
              </th>
              <th className="p-3.5 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-slate-300">
            {sortedVms.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-slate-500">
                  No virtual machines match your criteria. Try adjusting your filters or search query.
                </td>
              </tr>
            ) : (
              sortedVms.map((vm) => {
                const isSelected = selectedVmIds.includes(vm.id);
                const rec = vm.recommendation;

                return (
                  <tr
                    key={vm.id}
                    onClick={() => onSelectVm(vm)}
                    className={`hover:bg-slate-800/40 cursor-pointer transition-colors ${
                      isSelected ? 'bg-indigo-950/20' : ''
                    } ${vm.isApplied ? 'opacity-80' : ''}`}
                  >
                    {/* Checkbox */}
                    <td className="p-3.5 text-center" onClick={(e) => toggleSelectVm(vm.id, e)}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        className="rounded border-slate-700 text-indigo-600 focus:ring-0 bg-slate-900"
                      />
                    </td>

                    {/* VM Name & Workload */}
                    <td className="p-3.5">
                      <div className="font-medium text-slate-100 flex items-center gap-2">
                        <span>{vm.name}</span>
                        {getStatusBadge(vm.status, vm.isApplied)}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <span>{vm.workloadType}</span>
                        <span>·</span>
                        <span>{vm.tags.environment}</span>
                        <span>·</span>
                        <span className="font-mono text-slate-400">{vm.region}</span>
                      </div>
                    </td>

                    {/* Provider & Spec */}
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        {getProviderBadge(vm.provider)}
                        <span className="font-mono text-slate-200 font-semibold">{vm.instanceType}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        {vm.vCpu} vCPU / {vm.ramGb} GB RAM
                      </div>
                    </td>

                    {/* 30d Avg CPU / RAM */}
                    <td className="p-3.5 w-44">
                      <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1 font-mono">
                        <span>CPU: {vm.avgCpu30d}%</span>
                        <span>RAM: {vm.avgMem30d}%</span>
                      </div>
                      {/* CPU Bar */}
                      <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            vm.avgCpu30d > 80
                              ? 'bg-rose-500'
                              : vm.avgCpu30d < 15
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(vm.avgCpu30d, 100)}%` }}
                        />
                      </div>
                    </td>

                    {/* Optimization Target */}
                    <td className="p-3.5">
                      {rec ? (
                        <div>
                          <div className="font-mono font-semibold text-slate-200 flex items-center gap-1">
                            <span className="text-indigo-400">{rec.targetInstanceType}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {rec.conversionType} ({rec.targetVCpu} vCPU / {rec.targetRamGb} GB)
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-500 font-mono">Optimal</span>
                      )}
                    </td>

                    {/* Monthly Spend */}
                    <td className="p-3.5 text-right font-mono text-slate-200 font-semibold tabular-nums">
                      ${vm.monthlyCost.toFixed(2)}
                      {vm.unattachedDiskCost ? (
                        <div className="text-[10px] text-amber-400 font-normal">
                          +${vm.unattachedDiskCost} disk
                        </div>
                      ) : null}
                    </td>

                    {/* Potential Savings */}
                    <td className="p-3.5 text-right font-mono font-bold tabular-nums">
                      {rec && rec.monthlySavings !== 0 ? (
                        <div className={rec.monthlySavings > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {rec.monthlySavings > 0 ? `-$${rec.monthlySavings.toFixed(2)}` : `+$${Math.abs(rec.monthlySavings).toFixed(2)}`}
                          <div className="text-[10px] font-normal text-slate-400">
                            {rec.savingsPercentage > 0 ? `(${rec.savingsPercentage.toFixed(0)}%)` : '(upsize)'}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-500 font-normal">$0.00</span>
                      )}
                    </td>

                    {/* Action */}
                    <td className="p-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                      {vm.isApplied ? (
                        <span className="text-[11px] text-emerald-400 font-semibold bg-emerald-950/60 px-2 py-1 rounded border border-emerald-800/80">
                          Applied
                        </span>
                      ) : rec && rec.monthlySavings !== 0 ? (
                        <button
                          onClick={() => onApplyRightsizing(vm.id)}
                          className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-[11px] font-medium transition-colors whitespace-nowrap shadow-sm"
                        >
                          Rightsize
                        </button>
                      ) : (
                        <button
                          onClick={() => onSelectVm(vm)}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] font-medium transition-colors"
                        >
                          Details
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

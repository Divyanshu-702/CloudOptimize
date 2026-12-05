import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Plus,
  Search,
  RefreshCw,
  Server,
  Play,
  Square,
  Eye,
  Edit2,
  Trash2,
  Zap,
  ChevronUp,
  ChevronDown,
  Filter,
  Clock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { VM, CloudProvider, VMStatus, VMPriority } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { VmFormModal } from '../components/VmFormModal';
import { ResourceSchedulerModal } from '../components/ResourceSchedulerModal';
import { useVMs } from '../hooks';

export const VMManagement: React.FC = () => {
  const {
    filteredVMs: sortedVms,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    priorityFilter,
    setPriorityFilter,
    providerFilter,
    setProviderFilter,
    sortField,
    setSortField,
    sortOrder,
    setSortOrder,
    deleteVM,
    toggleStatus: toggleVMStatus,
    createVM: addVM,
    updateVM,
    refetch: refreshData,
    loading,
  } = useVMs();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSchedulerOpen, setIsSchedulerOpen] = useState(false);
  const [editingVm, setEditingVm] = useState<VM | null>(null);

  const canModify = user?.role === 'Admin' || user?.role === 'Manager';

  const handleSort = (field: 'name' | 'cpuUsage' | 'ramUsage' | 'hourlyCost') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const handleOpenAdd = () => {
    setEditingVm(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (vm: VM, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingVm(vm);
    setIsModalOpen(true);
  };

  const handleSaveVm = (data: any) => {
    if (editingVm) {
      updateVM(editingVm.id, data);
    } else {
      addVM(data);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white font-mono tracking-tight">Virtual Machines</h1>
          <p className="text-xs text-slate-400 mt-0.5">Manage, monitor, and scale your multi-cloud virtual machines.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsSchedulerOpen(true)}
            className="px-3.5 py-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 font-semibold rounded-xl text-xs transition-all flex items-center gap-2 font-mono"
            title="Open OptiSched-X – Intelligent Hybrid Scheduling for Cloud Scheduler"
          >
            <Clock className="w-4 h-4 text-amber-400" />
            <span>OptiSched-X Scheduler</span>
          </button>

          <button
            onClick={refreshData}
            className="p-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl transition-colors"
            title="Refresh list"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {canModify && (
            <button
              onClick={handleOpenAdd}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs transition-all shadow-md flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Add VM Instance</span>
            </button>
          )}
        </div>
      </div>

      {/* Control Bar: Search & Filters */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by VM name, provider, region, IP..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 font-sans"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-sans">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-300 font-mono focus:outline-none"
            >
              <option value="ALL">Status: All</option>
              <option value="Running">Running</option>
              <option value="Stopped">Stopped</option>
              <option value="Warning">Warning</option>
              <option value="Critical">Critical</option>
            </select>

            {/* Provider Filter */}
            <select
              value={providerFilter}
              onChange={(e) => setProviderFilter(e.target.value as any)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-300 font-mono focus:outline-none"
            >
              <option value="ALL">Provider: All</option>
              <option value="AWS">AWS</option>
              <option value="GCP">GCP</option>
              <option value="Azure">Azure</option>
              <option value="DigitalOcean">DigitalOcean</option>
            </select>

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-300 font-mono focus:outline-none"
            >
              <option value="ALL">Priority: All</option>
              <option value="Priority 1 – Critical">Priority 1 (Critical)</option>
              <option value="Priority 2 – High">Priority 2 (High)</option>
              <option value="Priority 3 – Medium">Priority 3 (Medium)</option>
              <option value="Priority 4 – Low">Priority 4 (Low)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main VM Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-slate-950 text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th
                  onClick={() => handleSort('name')}
                  className="p-3.5 cursor-pointer hover:text-white transition-colors"
                >
                  <div className="flex items-center gap-1">
                    <span>VM Name & Region</span>
                    {sortField === 'name' && (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                  </div>
                </th>
                <th className="p-3.5">Provider & Spec</th>
                <th
                  onClick={() => handleSort('cpuUsage')}
                  className="p-3.5 cursor-pointer hover:text-white transition-colors"
                >
                  <div className="flex items-center gap-1">
                    <span>CPU Usage</span>
                    {sortField === 'cpuUsage' && (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                  </div>
                </th>
                <th
                  onClick={() => handleSort('ramUsage')}
                  className="p-3.5 cursor-pointer hover:text-white transition-colors"
                >
                  <div className="flex items-center gap-1">
                    <span>RAM Usage</span>
                    {sortField === 'ramUsage' && (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                  </div>
                </th>
                <th
                  onClick={() => handleSort('hourlyCost')}
                  className="p-3.5 text-right cursor-pointer hover:text-white transition-colors"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Hourly / Monthly Cost</span>
                    {sortField === 'hourlyCost' && (sortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                  </div>
                </th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Priority</th>
                <th className="p-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {sortedVms.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500 font-sans">
                    No virtual machines match your filter criteria.
                  </td>
                </tr>
              ) : (
                sortedVms.map((vm) => (
                  <tr
                    key={vm.id}
                    onClick={() => navigate(`/vms/${vm.id}`)}
                    className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    {/* VM Name & Region */}
                    <td className="p-3.5">
                      <div className="font-bold text-slate-100 font-mono flex items-center gap-2">
                        <span>{vm.name}</span>
                        {vm.optimizationRecommended && (
                          <span className="p-1 bg-amber-950 text-amber-400 border border-amber-800 rounded font-mono text-[9px]" title="Optimization Available">
                            <Zap className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                        {vm.region} · <span className="text-slate-400">{vm.ipAddress}</span>
                      </div>
                    </td>

                    {/* Provider & Spec */}
                    <td className="p-3.5 font-mono">
                      <div className="font-semibold text-slate-200">{vm.provider}</div>
                      <div className="text-[11px] text-slate-400">
                        {vm.vCpuCount} vCPU / {vm.ramGb} GB RAM
                      </div>
                    </td>

                    {/* CPU Usage Bar */}
                    <td className="p-3.5 w-36">
                      <div className="flex justify-between text-[11px] font-mono text-slate-300 mb-1">
                        <span>CPU</span>
                        <span className="font-bold">{vm.cpuUsage}%</span>
                      </div>
                      <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            vm.cpuUsage > 80 ? 'bg-rose-500' : vm.cpuUsage < 20 ? 'bg-amber-500' : 'bg-blue-500'
                          }`}
                          style={{ width: `${vm.cpuUsage}%` }}
                        />
                      </div>
                    </td>

                    {/* RAM Usage Bar */}
                    <td className="p-3.5 w-36">
                      <div className="flex justify-between text-[11px] font-mono text-slate-300 mb-1">
                        <span>RAM</span>
                        <span className="font-bold">{vm.ramUsage}%</span>
                      </div>
                      <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            vm.ramUsage > 85 ? 'bg-rose-500' : 'bg-purple-500'
                          }`}
                          style={{ width: `${vm.ramUsage}%` }}
                        />
                      </div>
                    </td>

                    {/* Cost */}
                    <td className="p-3.5 text-right font-mono">
                      <div className="font-bold text-white">₹{(vm.hourlyCost || 0).toFixed(2)}/hr</div>
                      <div className="text-[10px] text-slate-400">₹{(vm.monthlyCost || 0).toLocaleString()}/mo</div>
                    </td>

                    {/* Status Badge */}
                    <td className="p-3.5">
                      <StatusBadge status={vm.status} />
                    </td>

                    {/* Priority Tier */}
                    <td className="p-3.5 font-mono text-[11px] text-slate-400">
                      {vm.priority.split(' – ')[1] || vm.priority}
                    </td>

                    {/* Action Buttons */}
                    <td className="p-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => navigate(`/vms/${vm.id}`)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
                          title="View VM Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {canModify && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleVMStatus(vm.id);
                              }}
                              className={`p-1.5 rounded-lg transition-colors ${
                                vm.status === 'Running'
                                  ? 'bg-amber-950/80 hover:bg-amber-900 text-amber-300'
                                  : 'bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300'
                              }`}
                              title={vm.status === 'Running' ? 'Stop VM' : 'Start VM'}
                            >
                              {vm.status === 'Running' ? <Square className="w-3.5 h-3.5 fill-amber-300" /> : <Play className="w-3.5 h-3.5 fill-emerald-300" />}
                            </button>

                            <button
                              onClick={(e) => handleOpenEdit(vm, e)}
                              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
                              title="Edit VM"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm(`Are you sure you want to delete ${vm.name}?`)) {
                                  deleteVM(vm.id);
                                }
                              }}
                              className="p-1.5 bg-rose-950/60 hover:bg-rose-900 text-rose-300 rounded-lg transition-colors"
                              title="Delete VM"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit VM Modal */}
      <VmFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveVm}
        editingVm={editingVm}
      />

      {/* Resource Scheduler Utility Modal */}
      <ResourceSchedulerModal
        isOpen={isSchedulerOpen}
        onClose={() => setIsSchedulerOpen(false)}
      />
    </div>
  );
};

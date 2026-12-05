import React, { useState, useEffect } from 'react';
import { X, Server, Save } from 'lucide-react';
import { VM, CloudProvider, VMPriority, VMStatus } from '../types';

interface VmFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (vmData: any) => void;
  editingVm?: VM | null;
}

export const VmFormModal: React.FC<VmFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingVm,
}) => {
  if (!isOpen) return null;

  const [name, setName] = useState('');
  const [provider, setProvider] = useState<CloudProvider>('AWS');
  const [region, setRegion] = useState('ap-south-1 (Mumbai)');
  const [cpuUsage, setCpuUsage] = useState(45);
  const [ramUsage, setRamUsage] = useState(50);
  const [storageUsage, setStorageUsage] = useState(35);
  const [hourlyCost, setHourlyCost] = useState(8.5);
  const [priority, setPriority] = useState<VMPriority>('Priority 2 – High');
  const [os, setOs] = useState<VM['os']>('Ubuntu 22.04 LTS');
  const [status, setStatus] = useState<VMStatus>('Running');

  useEffect(() => {
    if (editingVm) {
      setName(editingVm.name);
      setProvider(editingVm.provider);
      setRegion(editingVm.region);
      setCpuUsage(editingVm.cpuUsage);
      setRamUsage(editingVm.ramUsage);
      setStorageUsage(editingVm.storageUsage);
      setHourlyCost(editingVm.hourlyCost);
      setPriority(editingVm.priority);
      setOs(editingVm.os);
      setStatus(editingVm.status);
    } else {
      setName('');
      setProvider('AWS');
      setRegion('ap-south-1 (Mumbai)');
      setCpuUsage(45);
      setRamUsage(50);
      setStorageUsage(35);
      setHourlyCost(8.5);
      setPriority('Priority 2 – High');
      setOs('Ubuntu 22.04 LTS');
      setStatus('Running');
    }
  }, [editingVm, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSave({
      name: name.trim(),
      provider,
      region,
      cpuUsage: Number(cpuUsage),
      ramUsage: Number(ramUsage),
      storageUsage: Number(storageUsage),
      hourlyCost: Number(hourlyCost),
      priority,
      os,
      status,
      vCpuCount: 4,
      ramGb: 16,
      diskGb: 250,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4 text-slate-200 my-8">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-blue-950 text-blue-400 border border-blue-800 rounded-lg">
              <Server className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-white font-mono">
              {editingVm ? 'Edit Virtual Machine' : 'Add New Virtual Machine'}
            </h2>
          </div>

          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
          {/* VM Name */}
          <div>
            <label className="block text-slate-400 font-medium mb-1">VM Name</label>
            <input
              type="text"
              required
              placeholder="e.g. VM-Production-02"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-100 font-mono focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Provider & Region */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 font-medium mb-1">Cloud Provider</label>
              <select
                value={provider}
                onChange={(e) => {
                  const p = e.target.value as CloudProvider;
                  setProvider(p);
                  if (p === 'AWS') setRegion('ap-south-1 (Mumbai)');
                  else if (p === 'GCP') setRegion('asia-south1 (Delhi)');
                  else if (p === 'Azure') setRegion('centralindia (Pune)');
                  else setRegion('BLR1 (Bangalore)');
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-100 font-mono"
              >
                <option value="AWS">AWS EC2</option>
                <option value="GCP">Google Cloud Platform</option>
                <option value="Azure">Microsoft Azure</option>
                <option value="DigitalOcean">DigitalOcean</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 font-medium mb-1">Region</label>
              <input
                type="text"
                required
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-100 font-mono"
              />
            </div>
          </div>

          {/* CPU, RAM, Storage Usage */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-400 font-medium mb-1">CPU Usage (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={cpuUsage}
                onChange={(e) => setCpuUsage(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-slate-100 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-medium mb-1">RAM Usage (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={ramUsage}
                onChange={(e) => setRamUsage(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-slate-100 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-medium mb-1">Storage (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={storageUsage}
                onChange={(e) => setStorageUsage(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-slate-100 font-mono"
              />
            </div>
          </div>

          {/* Priority & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 font-medium mb-1">Priority Tier</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as VMPriority)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-100 font-mono"
              >
                <option value="Priority 1 – Critical">Priority 1 – Critical</option>
                <option value="Priority 2 – High">Priority 2 – High</option>
                <option value="Priority 3 – Medium">Priority 3 – Medium</option>
                <option value="Priority 4 – Low">Priority 4 – Low</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 font-medium mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as VMStatus)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-100 font-mono"
              >
                <option value="Running">Running</option>
                <option value="Stopped">Stopped</option>
                <option value="Warning">Warning</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>

          {/* Hourly Cost & OS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 font-medium mb-1">Hourly Cost (₹)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={hourlyCost}
                onChange={(e) => setHourlyCost(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-100 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-medium mb-1">Operating System</label>
              <select
                value={os}
                onChange={(e) => setOs(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-100 font-mono"
              >
                <option value="Ubuntu 22.04 LTS">Ubuntu 22.04 LTS</option>
                <option value="RHEL 9">RHEL 9</option>
                <option value="Windows Server 2022">Windows Server 2022</option>
                <option value="Debian 12">Debian 12</option>
              </select>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{editingVm ? 'Save Changes' : 'Save VM'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { X, Plus, Cpu, Server } from 'lucide-react';
import { VmInstance, CloudProvider } from '../types/vm';

interface CustomVmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddVm: (vm: VmInstance) => void;
}

export const CustomVmModal: React.FC<CustomVmModalProps> = ({ isOpen, onClose, onAddVm }) => {
  if (!isOpen) return null;

  const [name, setName] = useState('');
  const [provider, setProvider] = useState<CloudProvider>('AWS');
  const [instanceType, setInstanceType] = useState('c5.2xlarge');
  const [vCpu, setVCpu] = useState(8);
  const [ramGb, setRamGb] = useState(16);
  const [workloadType, setWorkloadType] = useState<VmInstance['workloadType']>('Web Frontend');
  const [avgCpu, setAvgCpu] = useState(12);
  const [monthlyCost, setMonthlyCost] = useState(248);
  const [environment, setEnvironment] = useState<'Production' | 'Development' | 'Staging'>('Production');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const isOver = avgCpu < 20;
    const isUnder = avgCpu > 80;
    const status = isOver ? 'overprovisioned' : isUnder ? 'underprovisioned' : 'optimal';

    const newVm: VmInstance = {
      id: `vm-${Date.now()}`,
      name: name.trim(),
      provider,
      region: provider === 'AWS' ? 'us-east-1' : provider === 'GCP' ? 'us-central1' : 'eastus',
      zone: provider === 'AWS' ? 'us-east-1a' : provider === 'GCP' ? 'us-central1-a' : 'eastus-1',
      instanceType,
      vCpu,
      ramGb,
      os: 'Linux (Ubuntu)',
      workloadType,
      status,
      avgCpu30d: avgCpu,
      peakCpu30d: Math.min(100, avgCpu * 1.8),
      avgMem30d: 35,
      monthlyCost,
      tags: {
        environment,
        owner: 'dev-team@company.com',
        costCenter: 'CC-100',
      },
      recommendation: isOver
        ? {
            targetInstanceType: provider === 'AWS' ? 'c6g.large' : provider === 'GCP' ? 'n2d-standard-2' : 'Standard_B2s',
            targetVCpu: Math.max(2, Math.floor(vCpu / 2)),
            targetRamGb: Math.max(4, Math.floor(ramGb / 2)),
            currentMonthlyCost: monthlyCost,
            targetMonthlyCost: Number((monthlyCost * 0.35).toFixed(2)),
            monthlySavings: Number((monthlyCost * 0.65).toFixed(2)),
            savingsPercentage: 65,
            reasoning: `Average CPU usage is ${avgCpu}%. Downsizing instance will retain sufficient headroom while cutting monthly spend by 65%.`,
            riskLevel: 'Low',
            conversionType: 'Downsize',
            terraformCode: `# Custom VM Terraform config\nresource "cloud_instance" "custom" {\n  instance_type = "target-small"\n}`,
            cliCommand: '# Execute cloud CLI resize',
          }
        : undefined,
      telemetryHistory: Array.from({ length: 24 }).map((_, i) => ({
        timestamp: `${i}:00`,
        cpuPercent: Number((avgCpu + (Math.random() * 6 - 3)).toFixed(1)),
        memoryPercent: 35,
        diskIops: 200,
        networkMbps: 50,
      })),
    };

    onAddVm(newVm);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4 text-slate-200">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Server className="w-5 h-5 text-indigo-400" />
            <h2 className="text-sm font-bold text-white font-mono">Add Custom VM Workload</h2>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-mono">
          <div>
            <label className="block text-slate-400 mb-1">Instance Name</label>
            <input
              type="text"
              required
              placeholder="e.g. prod-payment-gateway-01"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">Cloud Provider</label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as CloudProvider)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100"
              >
                <option value="AWS">AWS EC2</option>
                <option value="GCP">GCP Compute</option>
                <option value="Azure">Azure VM</option>
                <option value="On-Prem">On-Prem Hypervisor</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Environment</label>
              <select
                value={environment}
                onChange={(e) => setEnvironment(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100"
              >
                <option value="Production">Production</option>
                <option value="Development">Development</option>
                <option value="Staging">Staging</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">Instance Type</label>
              <input
                type="text"
                value={instanceType}
                onChange={(e) => setInstanceType(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">vCPUs</label>
              <input
                type="number"
                value={vCpu}
                onChange={(e) => setVCpu(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">RAM (GB)</label>
              <input
                type="number"
                value={ramGb}
                onChange={(e) => setRamGb(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">30-Day Avg CPU %</label>
              <input
                type="number"
                min="1"
                max="100"
                value={avgCpu}
                onChange={(e) => setAvgCpu(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Monthly Spend ($)</label>
              <input
                type="number"
                value={monthlyCost}
                onChange={(e) => setMonthlyCost(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> Add & Simulate Rightsizing
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React from 'react';
import { AlertTriangle, TrendingUp, Zap, HardDrive, Bell } from 'lucide-react';
import { VmInstance } from '../types/vm';

interface AnomalyAlertsProps {
  vms: VmInstance[];
}

export const AnomalyAlerts: React.FC<AnomalyAlertsProps> = ({ vms }) => {
  const anomalies = [
    {
      id: 'anom-1',
      title: 'Unexpected 240% CPU Spike detected',
      vmName: 'prod-postgres-db-primary',
      severity: 'Critical',
      time: '14 minutes ago',
      description: 'Continuous 99.2% CPU saturation on db.r5.2xlarge causing database connection pool latency.',
      action: 'Upgrade instance to Graviton3 r6g.4xlarge',
    },
    {
      id: 'anom-2',
      title: 'Orphaned 1.2TB Storage Volume Waste',
      vmName: 'legacy-monolith-worker-02',
      severity: 'Warning',
      time: '2 hours ago',
      description: 'Unattached EBS volume vol-0e89a3f29 incurring $144.00/mo without active VM mounting.',
      action: 'Purge snapshot volume',
    },
    {
      id: 'anom-3',
      title: 'Zero-Utilization Idle Staging VM',
      vmName: 'dev-staging-k8s-node-02',
      severity: 'Info',
      time: '1 day ago',
      description: 'Standard_D16s_v4 running 24/7 with under 1.2% CPU ($718.32/mo spend).',
      action: 'Apply auto-shutdown schedule',
    },
  ];

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-lg">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-rose-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Real-Time FinOps Cost Anomaly & Outage Alerts
          </h3>
        </div>
        <span className="text-[10px] font-mono bg-rose-950 text-rose-300 border border-rose-800 px-2 py-0.5 rounded">
          {anomalies.length} Active Anomaly Signals
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {anomalies.map((item) => (
          <div
            key={item.id}
            className={`p-4 rounded-xl border text-xs space-y-2 font-mono ${
              item.severity === 'Critical'
                ? 'bg-rose-950/30 border-rose-800/80 text-rose-200'
                : item.severity === 'Warning'
                ? 'bg-amber-950/30 border-amber-800/80 text-amber-200'
                : 'bg-slate-950 border-slate-800 text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-white text-[11px]">{item.title}</span>
              <span className="text-[9px] text-slate-400">{item.time}</span>
            </div>
            <div className="text-[11px] font-semibold text-slate-300">{item.vmName}</div>
            <p className="text-[11px] text-slate-400 font-sans">{item.description}</p>
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-indigo-300">
              <span>Rec: {item.action}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

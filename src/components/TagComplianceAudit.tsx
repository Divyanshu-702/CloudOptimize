import React from 'react';
import { ShieldCheck, ShieldAlert, Tag, AlertTriangle } from 'lucide-react';
import { VmInstance } from '../types/vm';

interface TagComplianceAuditProps {
  vms: VmInstance[];
}

export const TagComplianceAudit: React.FC<TagComplianceAuditProps> = ({ vms }) => {
  const untaggedVms = vms.filter(
    (v) => !v.tags.owner || !v.tags.costCenter || v.tags.owner.includes('legacy')
  );

  const complianceRate = Math.round(((vms.length - untaggedVms.length) / vms.length) * 100);

  return (
    <div className="space-y-6">
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4" /> FinOps Governance & Tag Audit
          </div>
          <h2 className="text-xl font-bold text-white font-mono">Cost Allocation Tag Hygiene</h2>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Strict FinOps governance requires every compute instance to specify an Owner, Cost Center, and Environment tag for multi-cloud showback/chargeback.
          </p>
        </div>

        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-right font-mono">
          <div className="text-[11px] text-slate-400">Governance Health Score</div>
          <div className={`text-2xl font-bold ${complianceRate > 80 ? 'text-emerald-400' : 'text-amber-400'}`}>
            {complianceRate}%
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            {vms.length - untaggedVms.length} of {vms.length} VMs compliant
          </div>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
          <Tag className="w-4 h-4 text-indigo-400" /> Non-Compliant / Unattributed Compute Resources
        </h3>

        {untaggedVms.length === 0 ? (
          <div className="p-6 text-center text-xs text-emerald-400 bg-emerald-950/20 border border-emerald-900/50 rounded-xl">
            All virtual machine instances pass mandatory FinOps tag compliance audits!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-950 text-slate-400 uppercase border-b border-slate-800">
                <tr>
                  <th className="p-3">Instance Name</th>
                  <th className="p-3">Provider</th>
                  <th className="p-3">Owner Tag</th>
                  <th className="p-3">Cost Center</th>
                  <th className="p-3">Audit Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {untaggedVms.map((vm) => (
                  <tr key={vm.id} className="hover:bg-slate-800/40">
                    <td className="p-3 font-semibold text-slate-100">{vm.name}</td>
                    <td className="p-3">{vm.provider}</td>
                    <td className="p-3 text-amber-400">{vm.tags.owner || 'MISSING OWNER'}</td>
                    <td className="p-3">{vm.tags.costCenter}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 bg-amber-950 text-amber-300 border border-amber-800 rounded text-[10px]">
                        Missing Chargeback Tag
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

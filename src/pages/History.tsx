import React from 'react';
import { History as HistoryIcon, Search, Download, Filter, Clock, Activity } from 'lucide-react';
import { useHistory } from '../hooks';

export const History: React.FC = () => {
  const {
    filteredLogs,
    searchTerm,
    setSearchTerm,
    actionFilter,
    setActionFilter,
    availableActions,
    exportCSV,
  } = useHistory();

  const handleExportCSV = () => {
    exportCSV();
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white font-mono tracking-tight flex items-center gap-2">
            <HistoryIcon className="w-5 h-5 text-blue-400" />
            VM Operations & Audit Trail
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">Immutable activity history of power state transitions, optimizations, and cost alerts.</p>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs transition-all shadow-sm flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          <span>Export Audit Trail (CSV)</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search activity by VM, user, or action..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 font-sans"
          />
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <Filter className="w-4 h-4 text-slate-500" />
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-300 focus:outline-none"
          >
            <option value="ALL">Action: All</option>
            <option value="VM Created">VM Created</option>
            <option value="VM Updated">VM Updated</option>
            <option value="VM Started">VM Started</option>
            <option value="VM Stopped">VM Stopped</option>
            <option value="Optimization Applied">Optimization Applied</option>
            <option value="Optimization Rejected">Optimization Rejected</option>
            <option value="Cost Alert Triggered">Cost Alert Triggered</option>
            <option value="VM Deleted">VM Deleted</option>
          </select>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-slate-950 text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">VM Instance</th>
                <th className="p-3.5">Action</th>
                <th className="p-3.5">Previous State</th>
                <th className="p-3.5">New State</th>
                <th className="p-3.5">Triggered By</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300 font-mono">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500 font-sans">
                    No activity logs match your search parameters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40">
                    <td className="p-3.5 text-slate-400 text-[11px] whitespace-nowrap">{log.timestamp}</td>
                    <td className="p-3.5 font-bold text-white">{log.vmName}</td>
                    <td className="p-3.5 text-blue-400 font-semibold">{log.action}</td>
                    <td className="p-3.5 text-slate-400 truncate max-w-xs">{log.previousState || 'N/A'}</td>
                    <td className="p-3.5 text-emerald-300 truncate max-w-xs">{log.newState || 'N/A'}</td>
                    <td className="p-3.5 text-slate-300">{log.user}</td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        log.status === 'Success'
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                          : log.status === 'Warning'
                          ? 'bg-amber-950 text-amber-300 border-amber-800'
                          : 'bg-rose-950 text-rose-300 border-rose-800'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

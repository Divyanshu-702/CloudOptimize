import { useState, useMemo, useCallback } from 'react';
import { ActivityLog } from '../types';
import { useApp } from '../context/AppContext';

export interface UseHistoryOptions {
  initialSearch?: string;
  initialAction?: string;
  initialStatus?: string;
}

export function useHistory(options: UseHistoryOptions = {}) {
  const context = useApp();
  const [searchTerm, setSearchTerm] = useState<string>(options.initialSearch || '');
  const [actionFilter, setActionFilter] = useState<string>(options.initialAction || 'ALL');
  const [statusFilter, setStatusFilter] = useState<string>(options.initialStatus || 'ALL');

  const activityLogs = context.activityLogs;

  const filteredLogs = useMemo(() => {
    return activityLogs.filter((log) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        !searchTerm ||
        log.vmName.toLowerCase().includes(term) ||
        log.user.toLowerCase().includes(term) ||
        log.action.toLowerCase().includes(term) ||
        (log.details && log.details.toLowerCase().includes(term));

      const matchesAction = actionFilter === 'ALL' || log.action === actionFilter;
      const matchesStatus = statusFilter === 'ALL' || log.status === statusFilter;

      return matchesSearch && matchesAction && matchesStatus;
    });
  }, [activityLogs, searchTerm, actionFilter, statusFilter]);

  // Aggregate stats on operations
  const stats = useMemo(() => {
    const total = activityLogs.length;
    const successCount = activityLogs.filter((l) => l.status === 'Success').length;
    const warningCount = activityLogs.filter((l) => l.status === 'Warning').length;
    const failedCount = activityLogs.filter((l) => l.status === 'Failed').length;
    const uniqueUsers = new Set(activityLogs.map((l) => l.user)).size;
    const uniqueVMs = new Set(activityLogs.map((l) => l.vmName)).size;

    return {
      total,
      successCount,
      warningCount,
      failedCount,
      uniqueUsers,
      uniqueVMs,
    };
  }, [activityLogs]);

  // Available unique action types for filter dropdowns
  const availableActions = useMemo(() => {
    const actions = Array.from(new Set(activityLogs.map((l) => l.action)));
    return ['ALL', ...actions];
  }, [activityLogs]);

  const exportCSV = useCallback(
    (customFilename?: string) => {
      if (filteredLogs.length === 0) return false;

      const reportData = filteredLogs.map((l) => ({
        Timestamp: l.timestamp,
        VMName: l.vmName,
        Action: l.action,
        PreviousState: l.previousState || 'N/A',
        NewState: l.newState || 'N/A',
        User: l.user,
        Status: l.status,
        Details: l.details || '',
      }));

      const header = Object.keys(reportData[0]).join(',');
      const rows = reportData.map((row) =>
        Object.values(row)
          .map((val) => `"${String(val).replace(/"/g, '""')}"`)
          .join(',')
      );
      const csvContent = 'data:text/csv;charset=utf-8,' + [header, ...rows].join('\n');

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute(
        'download',
        customFilename || `cloudoptimize_audit_trail_${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return true;
    },
    [filteredLogs]
  );

  const refetch = useCallback(async () => {
    await context.refreshData();
  }, [context]);

  return {
    activityLogs,
    filteredLogs,
    searchTerm,
    setSearchTerm,
    actionFilter,
    setActionFilter,
    statusFilter,
    setStatusFilter,
    availableActions,
    stats,
    loading: context.loading,
    exportCSV,
    refetch,
  };
}

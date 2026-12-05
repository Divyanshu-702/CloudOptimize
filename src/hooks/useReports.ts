import { useState, useCallback } from 'react';
import { reportService } from '../services/api';
import { useApp } from '../context/AppContext';
import { ReportItem } from '../types';

export function useReports() {
  const context = useApp();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reports = context.reports;

  const downloadReport = useCallback(
    async (id: string, filename?: string) => {
      setDownloadingId(id);
      setError(null);
      try {
        const response = await reportService.download(id);
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename || `report_${id}.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        return true;
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to download report');
        return false;
      } finally {
        setDownloadingId(null);
      }
    },
    []
  );

  const refetch = useCallback(async () => {
    await context.refreshData();
  }, [context]);

  return {
    reports,
    loading: context.loading,
    downloadingId,
    error,
    downloadReport,
    refetch,
  };
}

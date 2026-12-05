import { useState, useEffect, useCallback } from 'react';
import { analyticsService } from '../services/api';
import { useApp } from '../context/AppContext';

export function useAnalytics(range: string = '24h') {
  const context = useApp();
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [costData, setCostData] = useState<any>(null);
  const [utilizationData, setUtilizationData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, costRes, utilRes] = await Promise.all([
        analyticsService.getDashboard(),
        analyticsService.getCost(),
        analyticsService.getUtilization(range),
      ]);

      if (dashRes.data?.success) setDashboardData(dashRes.data.data);
      if (costRes.data?.success) setCostData(costRes.data.data);
      if (utilRes.data?.success) setUtilizationData(utilRes.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to fetch analytics');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return {
    kpis: context.kpis,
    dashboardData,
    costData,
    utilizationData,
    loading: loading || context.loading,
    error,
    refetch: fetchAnalytics,
  };
}

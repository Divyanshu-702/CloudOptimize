import { useState, useEffect, useCallback } from 'react';
import { settingsService } from '../services/api';

export interface EmailAlertLog {
  id: string;
  recipient: string;
  subject: string;
  bodyPreview: string;
  triggeredBy: 'WARNING_THRESHOLD' | 'CRITICAL_THRESHOLD' | 'EXCEEDED' | 'TEST_ALERT' | 'PER_VM_LIMIT';
  status: 'DELIVERED' | 'SIMULATED';
  timestamp: string;
}

export interface BudgetConfig {
  id: string;
  name: string;
  monthlyThreshold: number;
  warningThresholdPercent: number;
  criticalThresholdPercent: number;
  status: 'NORMAL' | 'WARNING' | 'CRITICAL' | 'EXCEEDED';
  notifyEmail: boolean;
  alertEmail?: string;
  perVmThreshold?: number;
  emailFrequency?: 'IMMEDIATE' | 'DAILY_DIGEST';
  lastCheckedAt: string;
  updatedAt: string;
  recentAlertLogs?: EmailAlertLog[];
}

export interface BudgetMetrics {
  monthlyThreshold: number;
  totalMonthlySpend: number;
  remainingBudget: number;
  usedPercent: number;
  status: 'NORMAL' | 'WARNING' | 'CRITICAL' | 'EXCEEDED';
  warningThresholdPercent: number;
  criticalThresholdPercent: number;
}

export interface BudgetSummaryData {
  config: BudgetConfig;
  metrics: BudgetMetrics;
}

export function useBudget() {
  const [budgetData, setBudgetData] = useState<BudgetSummaryData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBudget = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await settingsService.getBudget();
      if (res.data?.success) {
        setBudgetData(res.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to fetch budget configuration');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBudget();
  }, [fetchBudget]);

  const updateBudget = useCallback(
    async (updates: {
      monthlyThreshold?: number;
      warningThresholdPercent?: number;
      criticalThresholdPercent?: number;
      notifyEmail?: boolean;
      alertEmail?: string;
      perVmThreshold?: number;
      emailFrequency?: 'IMMEDIATE' | 'DAILY_DIGEST';
    }) => {
      setLoading(true);
      try {
        const res = await settingsService.updateBudgetConfig(updates);
        if (res.data?.success) {
          setBudgetData(res.data.data);
          return true;
        }
        return false;
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to update budget settings');
        return false;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const checkBudgetAlerts = useCallback(async () => {
    try {
      const res = await settingsService.checkBudgetAlerts();
      await fetchBudget();
      return res.data?.data;
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to check budget alerts');
      return null;
    }
  }, [fetchBudget]);

  const sendTestEmail = useCallback(async (email?: string) => {
    try {
      const res = await settingsService.sendTestEmail(email);
      await fetchBudget();
      return res.data?.data;
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send test email alert');
      return null;
    }
  }, [fetchBudget]);

  return {
    budgetData,
    metrics: budgetData?.metrics,
    config: budgetData?.config,
    loading,
    error,
    refetch: fetchBudget,
    updateBudget,
    checkBudgetAlerts,
    sendTestEmail,
  };
}

import { useState, useEffect, useCallback } from 'react';
import { billingClientService } from '../services/api';

export interface VmUsageSummary {
  vmId: string;
  vmName: string;
  provider: string;
  region: string;
  status: string;
  hourlyCost: number;
  activeHours: number;
  hourlyRate: number;
  pendingCharge: number;
  lastUpdated: string;
}

export interface BillingSummaryData {
  totalPendingAmount: number;
  totalBilledAmount: number;
  totalActiveVMs: number;
  totalActiveUsageHours: number;
  projectedMonthlySpend: number;
  vmBreakdown: VmUsageSummary[];
  pendingRecordsCount: number;
}

export function useBilling() {
  const [summary, setSummary] = useState<BillingSummaryData | null>(null);
  const [pendingRecords, setPendingRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBilling = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumRes, pendRes] = await Promise.all([
        billingClientService.getSummary(),
        billingClientService.getPending(),
      ]);

      if (sumRes.data?.success) {
        setSummary(sumRes.data.data);
      }
      if (pendRes.data?.success) {
        setPendingRecords(pendRes.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to fetch billing data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBilling();
  }, [fetchBilling]);

  const processUsageCharges = useCallback(async () => {
    setLoading(true);
    try {
      await billingClientService.processCharges();
      await fetchBilling();
      return true;
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to process usage charges');
      return false;
    } finally {
      setLoading(false);
    }
  }, [fetchBilling]);

  const finalizeCharge = useCallback(async (id: string, status: 'BILLED' | 'PAID' = 'BILLED') => {
    try {
      await billingClientService.finalizeCharge(id, status);
      await fetchBilling();
      return true;
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to finalize charge');
      return false;
    }
  }, [fetchBilling]);

  return {
    summary,
    pendingRecords,
    loading,
    error,
    refetch: fetchBilling,
    processUsageCharges,
    finalizeCharge,
  };
}

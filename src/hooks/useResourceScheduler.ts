import { useState, useEffect, useCallback } from 'react';
import { schedulerClientService } from '../services/api';

export interface ResourceScheduleItem {
  id: string;
  vmId: string;
  vmName: string;
  name: string;
  scheduleType: 'NIGHTLY_SHUTDOWN' | 'WEEKEND_OFF' | 'BUSINESS_HOURS_ONLY' | 'CUSTOM';
  stopTime: string;
  startTime: string;
  daysOfWeek: string;
  timezone: string;
  status: 'ACTIVE' | 'PAUSED';
  estimatedMonthlySavings: number;
  lastExecutedAt?: string;
  nextRunAction?: 'STOP' | 'START';
  nextRunTime?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SchedulerSummary {
  totalSchedules: number;
  activeSchedulesCount: number;
  pausedSchedulesCount: number;
  totalProjectedMonthlySavings: number;
  schedules: ResourceScheduleItem[];
}

export function useResourceScheduler() {
  const [summary, setSummary] = useState<SchedulerSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSchedules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await schedulerClientService.getSchedules();
      if (res.data?.success) {
        setSummary(res.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to fetch schedules');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  const createSchedule = useCallback(
    async (data: {
      vmId: string;
      name?: string;
      scheduleType?: string;
      stopTime?: string;
      startTime?: string;
      daysOfWeek?: string;
      timezone?: string;
    }) => {
      setLoading(true);
      try {
        await schedulerClientService.createSchedule(data);
        await fetchSchedules();
        return true;
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to create schedule');
        return false;
      } finally {
        setLoading(false);
      }
    },
    [fetchSchedules]
  );

  const toggleScheduleStatus = useCallback(
    async (id: string, currentStatus: 'ACTIVE' | 'PAUSED') => {
      const newStatus = currentStatus === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
      try {
        await schedulerClientService.updateSchedule(id, { status: newStatus });
        await fetchSchedules();
        return true;
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to toggle schedule status');
        return false;
      }
    },
    [fetchSchedules]
  );

  const deleteSchedule = useCallback(
    async (id: string) => {
      try {
        await schedulerClientService.deleteSchedule(id);
        await fetchSchedules();
        return true;
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to delete schedule');
        return false;
      }
    },
    [fetchSchedules]
  );

  const evaluateSchedules = useCallback(async () => {
    setLoading(true);
    try {
      const res = await schedulerClientService.evaluateSchedules();
      await fetchSchedules();
      return res.data?.data;
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to evaluate schedules');
      return null;
    } finally {
      setLoading(false);
    }
  }, [fetchSchedules]);

  return {
    schedules: summary?.schedules || [],
    summary,
    loading,
    error,
    refetch: fetchSchedules,
    createSchedule,
    toggleScheduleStatus,
    deleteSchedule,
    evaluateSchedules,
  };
}

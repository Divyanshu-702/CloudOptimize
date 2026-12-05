import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  VM,
  ActivityLog,
  NotificationItem,
  OptimizationRecommendation,
  ReportItem,
} from '../types';
import {
  vmService,
  optimizationService,
  analyticsService,
  notificationService,
  historyService,
  reportService,
} from '../services/api';
import { useAuth } from './AuthContext';

interface ToastState {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

interface AppContextType {
  vms: VM[];
  activityLogs: ActivityLog[];
  notifications: NotificationItem[];
  optimizations: OptimizationRecommendation[];
  reports: ReportItem[];
  toast: ToastState | null;
  loading: boolean;
  showToast: (message: string, type?: ToastState['type']) => void;
  addVM: (vmData: any) => Promise<boolean>;
  updateVM: (id: string, vmData: any) => Promise<boolean>;
  deleteVM: (id: string) => Promise<boolean>;
  toggleVMStatus: (id: string) => Promise<boolean>;
  applyOptimization: (optId: string) => Promise<boolean>;
  ignoreOptimization: (optId: string) => Promise<boolean>;
  markNotificationRead: (id: string) => Promise<void>;
  clearNotifications: () => Promise<void>;
  refreshData: () => Promise<void>;
  // Computed Dashboard Metrics from Backend API
  kpis: {
    totalVMs: number;
    runningVMs: number;
    stoppedVMs: number;
    warningVMs: number;
    criticalVMs: number;
    avgCpuUsage: number;
    avgRamUsage: number;
    monthlyCost: number;
    potentialMonthlySavings: number;
    optimizationScore: number;
  };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();

  const [vms, setVms] = useState<VM[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [optimizations, setOptimizations] = useState<OptimizationRecommendation[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [loading, setLoading] = useState(false);

  const [kpis, setKpis] = useState({
    totalVMs: 0,
    runningVMs: 0,
    stoppedVMs: 0,
    warningVMs: 0,
    criticalVMs: 0,
    avgCpuUsage: 0,
    avgRamUsage: 0,
    monthlyCost: 0,
    potentialMonthlySavings: 0,
    optimizationScore: 82,
  });

  const showToast = useCallback((message: string, type: ToastState['type'] = 'success') => {
    setToast({ id: `toast-${Date.now()}`, message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // Fetch full state from backend
  const fetchAllData = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const [vmsRes, optRes, notifRes, historyRes, reportsRes, kpiRes] = await Promise.all([
        vmService.getAll(),
        optimizationService.getAll(),
        notificationService.getAll(),
        historyService.getAll(),
        reportService.getAll(),
        analyticsService.getDashboard(),
      ]);

      if (vmsRes.data?.data) {
        // Map backend entities to frontend VM interface
        const mappedVms = vmsRes.data.data.map((v: any) => ({
          ...v,
          status: (v.status.charAt(0).toUpperCase() + v.status.slice(1).toLowerCase()) as VM['status'],
          priority: v.priority === 'CRITICAL' ? 'Priority 1 – Critical' : v.priority === 'HIGH' ? 'Priority 2 – High' : v.priority === 'MEDIUM' ? 'Priority 3 – Medium' : 'Priority 4 – Low',
          vCpuCount: v.cpuCores,
          ramGb: v.ramGB,
          diskGb: v.storageGB,
          os: v.operatingSystem,
          optimizationRecommended: v.hasRecommendation,
          recommendationDetails: v.recommendation ? {
            type: v.recommendation.type === 'DOWNSIZE_VM' ? 'Downsize VM' : v.recommendation.type === 'STOP_IDLE' ? 'Stop Idle VM' : 'Optimize Storage',
            description: v.recommendation.reason,
            recommendedCostMonthly: v.recommendation.recommendedCostMonthly,
            potentialSavingsMonthly: v.recommendation.potentialSavingsMonthly,
            recommendedConfig: v.recommendation.recommendedConfig,
            priority: v.recommendation.priority,
          } : undefined,
        }));
        setVms(mappedVms);
      }

      if (optRes.data?.data?.recommendations) {
        const mappedOpts = optRes.data.data.recommendations.map((o: any) => ({
          id: o.id,
          vmId: o.vmId,
          vmName: o.vmName,
          type: o.type === 'DOWNSIZE_VM' ? 'Downsize VM' : o.type === 'STOP_IDLE' ? 'Stop Idle VM' : o.type === 'OPTIMIZE_STORAGE' ? 'Optimize Storage' : 'Reserved Instance',
          category: o.category === 'COST_SAVING' ? 'Cost Saving' : o.category === 'IDLE_RESOURCES' ? 'Idle Resources' : 'Performance',
          priority: o.priority === 'HIGH' || o.priority === 'CRITICAL' ? 'High' : o.priority === 'MEDIUM' ? 'Medium' : 'Low',
          metrics: {
            cpuPercent: 20,
            ramPercent: 30,
          },
          currentCostMonthly: o.currentCostMonthly,
          recommendedCostMonthly: o.recommendedCostMonthly,
          potentialSavingsMonthly: o.potentialSavingsMonthly,
          currentConfig: o.currentConfig,
          recommendedConfig: o.recommendedConfig,
          reason: o.reason,
        }));
        setOptimizations(mappedOpts);
      }

      if (notifRes.data?.data) {
        setNotifications(
          notifRes.data.data.map((n: any) => ({
            ...n,
            type: n.type.toLowerCase().includes('alert') ? 'warning' : n.type === 'OPTIMIZATION' ? 'savings' : 'info',
            timestamp: new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }))
        );
      }

      if (historyRes.data?.data) {
        setActivityLogs(
          historyRes.data.data.map((l: any) => ({
            ...l,
            timestamp: new Date(l.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
          }))
        );
      }

      if (reportsRes.data?.data) {
        setReports(reportsRes.data.data);
      }

      if (kpiRes.data?.data) {
        const raw = kpiRes.data.data;
        setKpis({
          totalVMs: Number(raw.totalVMs) || 0,
          runningVMs: Number(raw.runningVMs) || 0,
          stoppedVMs: Number(raw.stoppedVMs) || 0,
          warningVMs: Number(raw.warningVMs) || 0,
          criticalVMs: Number(raw.criticalVMs) || 0,
          avgCpuUsage: Number(raw.avgCpuUsage) || 0,
          avgRamUsage: Number(raw.avgRamUsage) || 0,
          monthlyCost: Number(raw.monthlyCost) || 0,
          potentialMonthlySavings: Number(raw.potentialMonthlySavings ?? raw.potentialSavings) || 0,
          optimizationScore: Number(raw.optimizationScore) || 80,
        });
      }
    } catch (err: any) {
      console.error('Failed to fetch data from backend:', err);
      showToast('Error syncing with backend database', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, showToast]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Connect to Socket.IO for real-time VM monitoring
  useEffect(() => {
    if (!isAuthenticated) return;

    const socket: Socket = io(window.location.origin, {
      transports: ['websocket', 'polling'],
    });

    socket.on('vm_metrics_update', (data: { updates: Array<{ id: string; cpu: number; ram: number }> }) => {
      if (data.updates && data.updates.length > 0) {
        setVms((prev) =>
          prev.map((vm) => {
            const update = data.updates.find((u) => u.id === vm.id);
            if (update) {
              const newStatus =
                update.cpu >= 90 || update.ram >= 90
                  ? 'Critical'
                  : update.cpu >= 80 || update.ram >= 85
                  ? 'Warning'
                  : 'Running';
              return {
                ...vm,
                cpuUsage: update.cpu,
                ramUsage: update.ram,
                status: vm.status === 'Stopped' ? 'Stopped' : newStatus,
              };
            }
            return vm;
          })
        );
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated]);

  const addVM = async (vmData: any) => {
    try {
      const res = await vmService.create({
        name: vmData.name,
        provider: vmData.provider,
        region: vmData.region,
        operatingSystem: vmData.os,
        cpuCores: vmData.vCpuCount || 4,
        ramGB: vmData.ramGb || 16,
        storageGB: vmData.diskGb || 250,
        hourlyCost: vmData.hourlyCost,
        status: vmData.status ? vmData.status.toUpperCase() : 'RUNNING',
        priority: vmData.priority ? (vmData.priority.includes('Critical') ? 'CRITICAL' : vmData.priority.includes('High') ? 'HIGH' : vmData.priority.includes('Medium') ? 'MEDIUM' : 'LOW') : 'MEDIUM',
        cpuUsage: vmData.cpuUsage,
        ramUsage: vmData.ramUsage,
        storageUsage: vmData.storageUsage,
      });

      if (res.data.success) {
        showToast(`VM ${vmData.name} created successfully!`, 'success');
        await fetchAllData();
        return true;
      }
      return false;
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to create VM', 'error');
      return false;
    }
  };

  const updateVM = async (id: string, vmData: any) => {
    try {
      const res = await vmService.update(id, vmData);
      if (res.data.success) {
        showToast('VM parameters updated in database', 'success');
        await fetchAllData();
        return true;
      }
      return false;
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to update VM', 'error');
      return false;
    }
  };

  const deleteVM = async (id: string) => {
    try {
      const res = await vmService.delete(id);
      if (res.data.success) {
        showToast(res.data.message || 'VM decommissioned', 'success');
        await fetchAllData();
        return true;
      }
      return false;
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to delete VM', 'error');
      return false;
    }
  };

  const toggleVMStatus = async (id: string) => {
    try {
      const target = vms.find((v) => v.id === id);
      if (!target) return false;

      const isRunning = target.status === 'Running';
      const res = isRunning ? await vmService.stop(id) : await vmService.start(id);

      if (res.data.success) {
        showToast(res.data.message || 'Status updated', 'success');
        await fetchAllData();
        return true;
      }
      return false;
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to change power state', 'error');
      return false;
    }
  };

  const applyOptimization = async (optId: string) => {
    try {
      const res = await optimizationService.apply(optId);
      if (res.data.success) {
        showToast(res.data.message || 'Optimization applied!', 'success');
        await fetchAllData();
        return true;
      }
      return false;
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to apply optimization', 'error');
      return false;
    }
  };

  const ignoreOptimization = async (optId: string) => {
    try {
      const res = await optimizationService.ignore(optId);
      if (res.data.success) {
        showToast('Recommendation dismissed', 'info');
        await fetchAllData();
        return true;
      }
      return false;
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to dismiss recommendation', 'error');
      return false;
    }
  };

  const markNotificationRead = async (id: string) => {
    try {
      await notificationService.markRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch (e) {
      console.error(e);
    }
  };

  const clearNotifications = async () => {
    try {
      await notificationService.clearAll();
      setNotifications([]);
      showToast('Notifications cleared', 'info');
    } catch (e) {
      console.error(e);
    }
  };

  const refreshData = async () => {
    await fetchAllData();
    showToast('Infrastructure state synchronized with backend database', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        vms,
        activityLogs,
        notifications,
        optimizations,
        reports,
        toast,
        loading,
        showToast,
        addVM,
        updateVM,
        deleteVM,
        toggleVMStatus,
        applyOptimization,
        ignoreOptimization,
        markNotificationRead,
        clearNotifications,
        refreshData,
        kpis,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

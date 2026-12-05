import { useState, useEffect, useMemo, useCallback } from 'react';
import { VM, VMStatus, VMPriority, CloudProvider } from '../types';
import { vmService } from '../services/api';
import { useApp } from '../context/AppContext';

export interface VMFilterOptions {
  search?: string;
  status?: VMStatus | 'ALL';
  priority?: string;
  provider?: CloudProvider | 'ALL';
}

export interface UseVMsOptions {
  autoFetch?: boolean;
  initialFilters?: VMFilterOptions;
}

export function useVMs(options: UseVMsOptions = {}) {
  const { autoFetch = true, initialFilters } = options;
  const context = useApp();

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>(initialFilters?.search || '');
  const [statusFilter, setStatusFilter] = useState<VMStatus | 'ALL'>(initialFilters?.status || 'ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>(initialFilters?.priority || 'ALL');
  const [providerFilter, setProviderFilter] = useState<CloudProvider | 'ALL'>(initialFilters?.provider || 'ALL');
  const [sortField, setSortField] = useState<'name' | 'cpuUsage' | 'ramUsage' | 'hourlyCost' | 'monthlyCost'>('hourlyCost');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Load from context or standalone
  const vms = context.vms;

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await context.refreshData();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to refresh VMs';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [context]);

  useEffect(() => {
    if (autoFetch && vms.length === 0) {
      refetch();
    }
  }, [autoFetch, vms.length, refetch]);

  // Client-side filtering & sorting for instant UI reactivity
  const filteredVMs = useMemo(() => {
    return vms.filter((vm) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        !searchTerm ||
        vm.name.toLowerCase().includes(term) ||
        vm.provider.toLowerCase().includes(term) ||
        vm.region.toLowerCase().includes(term) ||
        vm.ipAddress.includes(term);

      const matchesStatus = statusFilter === 'ALL' || vm.status === statusFilter;
      const matchesPriority = priorityFilter === 'ALL' || vm.priority === priorityFilter;
      const matchesProvider = providerFilter === 'ALL' || vm.provider === providerFilter;

      return matchesSearch && matchesStatus && matchesPriority && matchesProvider;
    });
  }, [vms, searchTerm, statusFilter, priorityFilter, providerFilter]);

  const sortedVMs = useMemo(() => {
    return [...filteredVMs].sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];

      if (typeof valA === 'string' && typeof valB === 'string') {
        return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }

      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortOrder === 'asc' ? valA - valB : valB - valA;
      }

      return 0;
    });
  }, [filteredVMs, sortField, sortOrder]);

  // Aggregate Stats
  const stats = useMemo(() => {
    const total = vms.length;
    const running = vms.filter((v) => v.status === 'Running').length;
    const stopped = vms.filter((v) => v.status === 'Stopped').length;
    const warning = vms.filter((v) => v.status === 'Warning').length;
    const critical = vms.filter((v) => v.status === 'Critical').length;
    const totalHourlyCost = vms.reduce((acc, v) => acc + (v.hourlyCost || 0), 0);
    const totalMonthlyCost = vms.reduce((acc, v) => acc + (v.monthlyCost || 0), 0);
    const avgCpu = total > 0 ? Math.round(vms.reduce((acc, v) => acc + v.cpuUsage, 0) / total) : 0;
    const avgRam = total > 0 ? Math.round(vms.reduce((acc, v) => acc + v.ramUsage, 0) / total) : 0;

    return {
      total,
      running,
      stopped,
      warning,
      critical,
      totalHourlyCost,
      totalMonthlyCost,
      avgCpu,
      avgRam,
    };
  }, [vms]);

  // Mutations
  const createVM = useCallback(
    async (vmData: any) => {
      setLoading(true);
      setError(null);
      try {
        const success = await context.addVM(vmData);
        return { success };
      } catch (err: any) {
        const msg = err.response?.data?.message || err.message || 'Failed to create VM';
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    [context]
  );

  const updateVM = useCallback(
    async (id: string, vmData: any) => {
      setLoading(true);
      setError(null);
      try {
        const success = await context.updateVM(id, vmData);
        return { success };
      } catch (err: any) {
        const msg = err.response?.data?.message || err.message || 'Failed to update VM';
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    [context]
  );

  const deleteVM = useCallback(
    async (id: string) => {
      setLoading(true);
      setError(null);
      try {
        const success = await context.deleteVM(id);
        return { success };
      } catch (err: any) {
        const msg = err.response?.data?.message || err.message || 'Failed to delete VM';
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    [context]
  );

  const toggleStatus = useCallback(
    async (id: string) => {
      return context.toggleVMStatus(id);
    },
    [context]
  );

  const startVM = useCallback(
    async (id: string) => {
      try {
        await vmService.start(id);
        await refetch();
        context.showToast('VM instance started successfully', 'success');
        return true;
      } catch (err: any) {
        context.showToast(err.response?.data?.message || 'Failed to start VM', 'error');
        return false;
      }
    },
    [context, refetch]
  );

  const stopVM = useCallback(
    async (id: string) => {
      try {
        await vmService.stop(id);
        await refetch();
        context.showToast('VM instance stopped successfully', 'info');
        return true;
      } catch (err: any) {
        context.showToast(err.response?.data?.message || 'Failed to stop VM', 'error');
        return false;
      }
    },
    [context, refetch]
  );

  return {
    vms,
    filteredVMs: sortedVMs,
    rawFilteredVMs: filteredVMs,
    loading: loading || context.loading,
    error,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    priorityFilter,
    setPriorityFilter,
    providerFilter,
    setProviderFilter,
    sortField,
    setSortField,
    sortOrder,
    setSortOrder,
    stats,
    refetch,
    createVM,
    updateVM,
    deleteVM,
    toggleStatus,
    startVM,
    stopVM,
  };
}

export function useVMDetails(id: string | undefined) {
  const context = useApp();
  const [vm, setVm] = useState<VM | null>(null);
  const [metricsHistory, setMetricsHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await vmService.getById(id);
      if (res.data?.success) {
        setVm(res.data.data);
        if (res.data.metricsHistory) {
          setMetricsHistory(res.data.metricsHistory);
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load VM details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const update = useCallback(
    async (data: any) => {
      if (!id) return false;
      const success = await context.updateVM(id, data);
      if (success) {
        await fetchDetails();
      }
      return success;
    },
    [id, context, fetchDetails]
  );

  const toggleStatus = useCallback(async () => {
    if (!id) return false;
    const success = await context.toggleVMStatus(id);
    if (success) {
      await fetchDetails();
    }
    return success;
  }, [id, context, fetchDetails]);

  return {
    vm,
    metricsHistory,
    loading,
    error,
    refetch: fetchDetails,
    update,
    toggleStatus,
  };
}

import { useState, useMemo, useCallback } from 'react';
import { OptimizationRecommendation } from '../types';
import { useApp } from '../context/AppContext';

export interface UseOptimizationOptions {
  initialCategory?: string;
  initialPriority?: string;
}

export function useOptimization(options: UseOptimizationOptions = {}) {
  const context = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>(options.initialCategory || 'ALL');
  const [selectedPriority, setSelectedPriority] = useState<string>(options.initialPriority || 'ALL');
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [ignoringId, setIgnoringId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const optimizations = context.optimizations;
  const kpis = context.kpis;

  // Filter recommendations by category & priority
  const filteredOptimizations = useMemo(() => {
    return optimizations.filter((opt) => {
      let matchesCategory = true;
      if (selectedCategory === 'ALL') {
        matchesCategory = true;
      } else if (selectedCategory === 'High Priority') {
        matchesCategory = opt.priority === 'High';
      } else {
        matchesCategory = opt.category === selectedCategory;
      }

      let matchesPriority = true;
      if (selectedPriority !== 'ALL') {
        matchesPriority = opt.priority === selectedPriority;
      }

      return matchesCategory && matchesPriority;
    });
  }, [optimizations, selectedCategory, selectedPriority]);

  // Aggregate Optimization Stats
  const stats = useMemo(() => {
    const totalCount = optimizations.length;
    const totalPotentialSavings = optimizations.reduce(
      (acc, opt) => acc + (opt.potentialSavingsMonthly || 0),
      0
    );
    const highPriorityCount = optimizations.filter((opt) => opt.priority === 'High').length;
    const mediumPriorityCount = optimizations.filter((opt) => opt.priority === 'Medium').length;
    const lowPriorityCount = optimizations.filter((opt) => opt.priority === 'Low').length;

    const categoryBreakdown = optimizations.reduce((acc, opt) => {
      acc[opt.category] = (acc[opt.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalCount,
      totalPotentialSavings,
      highPriorityCount,
      mediumPriorityCount,
      lowPriorityCount,
      categoryBreakdown,
      optimizationScore: kpis.optimizationScore || 85,
    };
  }, [optimizations, kpis]);

  const applyOptimization = useCallback(
    async (optId: string) => {
      setApplyingId(optId);
      setError(null);
      try {
        const success = await context.applyOptimization(optId);
        return success;
      } catch (err: any) {
        const msg = err.response?.data?.message || err.message || 'Failed to apply optimization';
        setError(msg);
        return false;
      } finally {
        setApplyingId(null);
      }
    },
    [context]
  );

  const ignoreOptimization = useCallback(
    async (optId: string) => {
      setIgnoringId(optId);
      setError(null);
      try {
        const success = await context.ignoreOptimization(optId);
        return success;
      } catch (err: any) {
        const msg = err.response?.data?.message || err.message || 'Failed to dismiss optimization';
        setError(msg);
        return false;
      } finally {
        setIgnoringId(null);
      }
    },
    [context]
  );

  const refetch = useCallback(async () => {
    try {
      await context.refreshData();
    } catch (err: any) {
      setError(err.message || 'Failed to refresh recommendations');
    }
  }, [context]);

  return {
    optimizations,
    filteredOptimizations,
    selectedCategory,
    setSelectedCategory,
    selectedPriority,
    setSelectedPriority,
    stats,
    kpis,
    loading: context.loading,
    error,
    applyingId,
    ignoringId,
    applyOptimization,
    ignoreOptimization,
    refetch,
  };
}

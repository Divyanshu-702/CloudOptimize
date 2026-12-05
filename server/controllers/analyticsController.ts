import { Response } from 'express';
import { database } from '../db/database';
import { AuthRequest } from '../middleware/auth';

export const getDashboardAnalytics = async (req: AuthRequest, res: Response) => {
  try {
    const vms = database.vms.findMany();
    const recommendations = database.recommendations.findMany('PENDING');

    const totalVMs = vms.length;
    const runningVMs = vms.filter((v) => v.status === 'RUNNING').length;
    const stoppedVMs = vms.filter((v) => v.status === 'STOPPED').length;
    const warningVMs = vms.filter((v) => v.status === 'WARNING').length;
    const criticalVMs = vms.filter((v) => v.status === 'CRITICAL').length;

    const avgCpuUsage = totalVMs > 0 ? Math.round(vms.reduce((s, v) => s + v.cpuUsage, 0) / totalVMs) : 0;
    const avgRamUsage = totalVMs > 0 ? Math.round(vms.reduce((s, v) => s + v.ramUsage, 0) / totalVMs) : 0;

    const monthlyCost = vms.reduce((s, v) => s + v.monthlyCost, 0);
    const potentialSavings = recommendations.reduce((s, r) => s + Math.max(0, r.potentialSavingsMonthly), 0);

    // Dynamic Optimization Score Calculation (0 - 100)
    const criticalPenalty = criticalVMs * 10;
    const warningPenalty = warningVMs * 5;
    const recommendationPenalty = Math.min(25, recommendations.length * 4);
    const stoppedPenalty = stoppedVMs * 2;
    const score = Math.max(30, Math.min(100, 100 - criticalPenalty - warningPenalty - recommendationPenalty - stoppedPenalty));

    return res.json({
      success: true,
      data: {
        totalVMs,
        runningVMs,
        stoppedVMs,
        warningVMs,
        criticalVMs,
        avgCpuUsage,
        avgRamUsage,
        monthlyCost,
        potentialSavings,
        potentialMonthlySavings: potentialSavings,
        optimizationScore: score,
        budgetThreshold: database.budget.get(),
      },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to compute dashboard analytics', errors: [err.message] });
  }
};

export const getCostAnalytics = async (req: AuthRequest, res: Response) => {
  try {
    const vms = database.vms.findMany();
    const recommendations = database.recommendations.findMany('PENDING');

    const totalHourly = vms.reduce((s, v) => s + v.hourlyCost, 0);
    const totalDaily = totalHourly * 24;
    const totalMonthly = vms.reduce((s, v) => s + v.monthlyCost, 0);
    const totalYearly = totalHourly * 24 * 365;

    const potentialMonthlySavings = recommendations.reduce((s, r) => s + Math.max(0, r.potentialSavingsMonthly), 0);
    const potentialYearlySavings = potentialMonthlySavings * 12;

    // Cost by VM
    const costByVM = vms.map((v) => ({
      name: v.name.replace('VM-', ''),
      fullName: v.name,
      monthly: v.monthlyCost,
      hourly: v.hourlyCost,
      provider: v.provider,
      status: v.status,
    }));

    // Cost by Provider
    const providerMap: Record<string, number> = {};
    vms.forEach((v) => {
      providerMap[v.provider] = (providerMap[v.provider] || 0) + v.monthlyCost;
    });

    const costByProvider = Object.entries(providerMap).map(([provider, spend]) => ({
      name: provider,
      value: spend,
      color: provider === 'AWS' ? '#f59e0b' : provider === 'GCP' ? '#06b6d4' : provider === 'Azure' ? '#3b82f6' : '#a855f7',
    }));

    // Cost by Region
    const regionMap: Record<string, number> = {};
    vms.forEach((v) => {
      const reg = v.region.split(' ')[0];
      regionMap[reg] = (regionMap[reg] || 0) + v.monthlyCost;
    });

    const costByRegion = Object.entries(regionMap).map(([region, spend]) => ({
      region,
      spend,
    }));

    // Savings by Category
    const savingsByCategory = [
      { name: 'Downsize VM', savings: recommendations.filter((r) => r.type === 'DOWNSIZE_VM').reduce((s, r) => s + r.potentialSavingsMonthly, 0) },
      { name: 'Stop Idle', savings: recommendations.filter((r) => r.type === 'STOP_IDLE').reduce((s, r) => s + r.potentialSavingsMonthly, 0) },
      { name: 'Storage Optimization', savings: recommendations.filter((r) => r.type === 'OPTIMIZE_STORAGE').reduce((s, r) => s + r.potentialSavingsMonthly, 0) },
      { name: 'Reserved Commitments', savings: recommendations.filter((r) => r.type === 'HIGH_COST').reduce((s, r) => s + r.potentialSavingsMonthly, 0) },
    ];

    return res.json({
      success: true,
      data: {
        totalHourly,
        totalDaily,
        totalMonthly,
        totalYearly,
        potentialMonthlySavings,
        potentialYearlySavings,
        costByVM,
        costByProvider,
        costByRegion,
        savingsByCategory,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to compute cost analytics', errors: [err.message] });
  }
};

export const getUtilizationAnalytics = async (req: AuthRequest, res: Response) => {
  try {
    const { range = '24h' } = req.query;

    if (range === '24h') {
      return res.json({
        success: true,
        data: [
          { time: '00:00', cpu: 38, ram: 48, storage: 40, netIn: 120, netOut: 210 },
          { time: '04:00', cpu: 28, ram: 42, storage: 40, netIn: 80, netOut: 140 },
          { time: '08:00', cpu: 52, ram: 58, storage: 42, netIn: 340, netOut: 480 },
          { time: '12:00', cpu: 68, ram: 65, storage: 43, netIn: 510, netOut: 720 },
          { time: '16:00', cpu: 62, ram: 61, storage: 45, netIn: 480, netOut: 650 },
          { time: '20:00', cpu: 48, ram: 56, storage: 45, netIn: 290, netOut: 390 },
        ],
      });
    }

    if (range === '7d') {
      return res.json({
        success: true,
        data: [
          { time: 'Mon', cpu: 42, ram: 50, storage: 40, netIn: 210, netOut: 320 },
          { time: 'Tue', cpu: 58, ram: 62, storage: 41, netIn: 380, netOut: 520 },
          { time: 'Wed', cpu: 64, ram: 68, storage: 42, netIn: 450, netOut: 610 },
          { time: 'Thu', cpu: 51, ram: 55, storage: 43, netIn: 320, netOut: 440 },
          { time: 'Fri', cpu: 49, ram: 54, storage: 44, netIn: 310, netOut: 420 },
          { time: 'Sat', cpu: 32, ram: 44, storage: 45, netIn: 140, netOut: 210 },
          { time: 'Sun', cpu: 28, ram: 40, storage: 45, netIn: 110, netOut: 180 },
        ],
      });
    }

    return res.json({
      success: true,
      data: [
        { time: 'Week 1', cpu: 40, ram: 48, storage: 38, netIn: 220, netOut: 310 },
        { time: 'Week 2', cpu: 52, ram: 58, storage: 40, netIn: 360, netOut: 490 },
        { time: 'Week 3', cpu: 61, ram: 64, storage: 42, netIn: 430, netOut: 580 },
        { time: 'Week 4', cpu: 48, ram: 56, storage: 45, netIn: 290, netOut: 410 },
      ],
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to compute utilization analytics', errors: [err.message] });
  }
};

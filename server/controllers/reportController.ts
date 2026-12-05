import { Response } from 'express';
import { database } from '../db/database';
import { AuthRequest } from '../middleware/auth';

export const getReports = async (req: AuthRequest, res: Response) => {
  try {
    const reports = database.reports.findMany();
    const formatted = reports.map((r) => ({
      ...r,
      metrics: JSON.parse(r.metricsJson),
    }));

    return res.json({
      success: true,
      data: formatted,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch reports', errors: [err.message] });
  }
};

export const getReportById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const report = database.reports.findById(id);

    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    return res.json({
      success: true,
      data: {
        ...report,
        metrics: JSON.parse(report.metricsJson),
      },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to load report', errors: [err.message] });
  }
};

export const downloadReport = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const report = database.reports.findById(id);

    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    const metricsObj = JSON.parse(report.metricsJson);
    const csvRows = [
      `"Report Title","${report.title}"`,
      `"Generated Date","${report.generatedDate}"`,
      `"Executive Summary","${report.summary.replace(/"/g, '""')}"`,
      '',
      '"Metric Name","Metric Value"',
      ...Object.entries(metricsObj).map(([k, v]) => `"${k}","${v}"`),
    ];

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${report.title.toLowerCase().replace(/\s+/g, '_')}.csv"`);
    return res.send(csvRows.join('\n'));
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to download report', errors: [err.message] });
  }
};

export const getMonthlyExportData = async (req: AuthRequest, res: Response) => {
  try {
    const vms = database.vms.findMany();
    const recommendations = database.recommendations.findMany();
    const totalVMs = vms.length;
    const runningVMs = vms.filter((v) => v.status === 'RUNNING').length;
    const stoppedVMs = vms.filter((v) => v.status === 'STOPPED').length;

    const totalMonthlyCost = vms.reduce((sum: number, v) => sum + (v.monthlyCost || 0), 0);
    const avgCpuUsage = Math.round(vms.reduce((sum: number, v) => sum + (v.cpuUsage || 0), 0) / (totalVMs || 1));
    const avgRamUsage = Math.round(vms.reduce((sum: number, v) => sum + (v.ramUsage || 0), 0) / (totalVMs || 1));

    // Cloud provider breakdown
    const providerCosts: Record<string, number> = {};
    const providerCounts: Record<string, number> = {};
    vms.forEach((v) => {
      const p = v.provider || 'AWS';
      providerCosts[p] = (providerCosts[p] || 0) + (v.monthlyCost || 0);
      providerCounts[p] = (providerCounts[p] || 0) + 1;
    });

    // Savings summary
    const totalPotentialSavings = recommendations.reduce((sum: number, opt) => sum + (opt.potentialSavingsMonthly || 0), 0);

    const data = {
      period: 'September 2026',
      generatedAt: new Date().toISOString(),
      summary: {
        totalMonthlySpend: totalMonthlyCost,
        totalVMs,
        runningVMs,
        stoppedVMs,
        avgCpuUsage,
        avgRamUsage,
        totalPotentialSavings,
        activeOptimizationsCount: recommendations.length,
      },
      providerBreakdown: Object.entries(providerCosts).map(([provider, cost]) => ({
        provider,
        cost,
        vmCount: providerCounts[provider] || 0,
        percentage: Math.round((cost / (totalMonthlyCost || 1)) * 100),
      })),
      vmUtilizationList: vms.map((v) => ({
        id: v.id,
        name: v.name,
        provider: v.provider,
        instanceType: `${v.cpuCores} vCPU / ${v.ramGB} GB`,
        status: v.status,
        region: v.region,
        cpuUsage: v.cpuUsage,
        ramUsage: v.ramUsage,
        diskSizeGB: v.storageGB || 100,
        monthlyCost: v.monthlyCost,
      })),
      optimizationsList: recommendations.map((o) => ({
        id: o.id,
        vmName: o.vmName,
        type: o.type,
        monthlySavings: o.potentialSavingsMonthly,
        impactScore: o.priority === 'HIGH' || o.priority === 'CRITICAL' ? 9 : 6,
      })),
    };

    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to generate monthly export data', errors: [err.message] });
  }
};


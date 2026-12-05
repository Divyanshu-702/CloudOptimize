import { Response } from 'express';
import { database } from '../db/database';
import { AuthRequest } from '../middleware/auth';
import { runOptimizationEngine } from '../services/optimizationEngine';

export const getRecommendations = async (req: AuthRequest, res: Response) => {
  try {
    // Run the automated optimization engine to refresh candidates
    runOptimizationEngine();

    const { category, priority, status } = req.query;
    let recs = database.recommendations.findMany();

    // Default to PENDING unless explicitly specified
    if (!status) {
      recs = recs.filter((r) => r.status === 'PENDING');
    } else if (status !== 'ALL') {
      recs = recs.filter((r) => r.status === status);
    }

    if (category && typeof category === 'string' && category !== 'ALL') {
      recs = recs.filter((r) => r.category === category);
    }

    if (priority && typeof priority === 'string' && priority !== 'ALL') {
      recs = recs.filter((r) => r.priority === priority.toUpperCase());
    }

    const totalPotentialSavings = recs.reduce((sum, r) => sum + Math.max(0, r.potentialSavingsMonthly), 0);

    return res.json({
      success: true,
      data: {
        recommendations: recs,
        totalPotentialSavings,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch recommendations', errors: [err.message] });
  }
};

export const applyRecommendation = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const rec = database.recommendations.findById(id);

    if (!rec) {
      return res.status(404).json({ success: false, message: 'Optimization recommendation not found' });
    }

    const vm = database.vms.findById(rec.vmId);
    if (!vm) {
      return res.status(404).json({ success: false, message: 'Target VM no longer exists' });
    }

    const previousConfig = `${vm.cpuCores} vCPU / ${vm.ramGB} GB RAM (₹${vm.monthlyCost}/mo)`;

    // Apply the recommended configuration to the VM
    let updatedStatus = vm.status;
    let updatedHourly = Number((rec.recommendedCostMonthly / (24 * 30)).toFixed(2));
    let updatedCores = vm.cpuCores;
    let updatedRam = vm.ramGB;
    let updatedStorage = vm.storageGB;

    if (rec.type === 'STOP_IDLE') {
      updatedStatus = 'STOPPED';
      updatedHourly = 0;
    } else if (rec.type === 'DOWNSIZE_VM') {
      updatedCores = Math.max(1, Math.floor(vm.cpuCores / 2));
      updatedRam = Math.max(2, Math.floor(vm.ramGB / 2));
    } else if (rec.type === 'REDUCE_RAM') {
      updatedRam = Math.max(2, Math.floor(vm.ramGB / 2));
    } else if (rec.type === 'OPTIMIZE_STORAGE') {
      updatedStorage = Math.max(50, Math.round(vm.storageGB * 0.7));
    } else if (rec.type === 'SCALE_UP') {
      updatedCores = vm.cpuCores * 2;
      updatedRam = vm.ramGB * 2;
    }

    const updatedVM = database.vms.update(vm.id, {
      status: updatedStatus,
      hourlyCost: updatedHourly,
      monthlyCost: rec.recommendedCostMonthly,
      cpuCores: updatedCores,
      ramGB: updatedRam,
      storageGB: updatedStorage,
    });

    // Mark recommendation as APPLIED
    database.recommendations.update(rec.id, { status: 'APPLIED' });

    const userLabel = req.user ? `${req.user.name} (${req.user.role})` : 'Administrator';

    // Record OptimizationAction audit
    database.actions.create({
      vmId: vm.id,
      vmName: vm.name,
      actionType: rec.type,
      previousConfig,
      newConfig: rec.recommendedConfig,
      monthlySavings: rec.potentialSavingsMonthly,
      executedBy: userLabel,
    });

    // Create ActivityLog
    database.activityLogs.create({
      vmId: vm.id,
      vmName: vm.name,
      action: 'Optimization Applied',
      previousState: previousConfig,
      newState: rec.recommendedConfig,
      user: userLabel,
      status: 'SUCCESS',
      details: `Applied ${rec.type}. Saved ₹${rec.potentialSavingsMonthly.toLocaleString()}/month.`,
    });

    // Create Notification
    database.notifications.create({
      title: 'Optimization Applied',
      message: `Successfully rightsized ${vm.name}. Net monthly savings: ₹${rec.potentialSavingsMonthly.toLocaleString()}.`,
      type: 'OPTIMIZATION',
      read: false,
      link: `/vms/${vm.id}`,
    });

    return res.json({
      success: true,
      message: `Optimization applied to ${vm.name}. Saved ₹${rec.potentialSavingsMonthly.toLocaleString()}/month.`,
      data: {
        vm: updatedVM,
        savings: rec.potentialSavingsMonthly,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to apply optimization', errors: [err.message] });
  }
};

export const ignoreRecommendation = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const rec = database.recommendations.findById(id);

    if (!rec) {
      return res.status(404).json({ success: false, message: 'Optimization recommendation not found' });
    }

    database.recommendations.update(id, { status: 'IGNORED' });

    database.activityLogs.create({
      vmId: rec.vmId,
      vmName: rec.vmName,
      action: 'Optimization Ignored',
      previousState: rec.type,
      newState: 'Dismissed',
      user: req.user ? `${req.user.name} (${req.user.role})` : 'User',
      status: 'WARNING',
      details: `User dismissed ${rec.type} recommendation.`,
    });

    return res.json({
      success: true,
      message: `Recommendation for ${rec.vmName} dismissed`,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to dismiss recommendation', errors: [err.message] });
  }
};

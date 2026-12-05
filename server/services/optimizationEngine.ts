import { database, VMEntity, OptimizationRecommendationEntity } from '../db/database';

export function runOptimizationEngine(): OptimizationRecommendationEntity[] {
  const vms = database.vms.findMany();
  const existingRecs = database.recommendations.findMany();

  vms.forEach((vm) => {
    // Check if an active pending recommendation already exists for this VM
    const hasPending = existingRecs.some((r) => r.vmId === vm.id && r.status === 'PENDING');
    if (hasPending) return;

    // RULE 3 - IDLE VM (Highest priority check)
    if (vm.status === 'STOPPED' || (vm.cpuUsage < 5 && vm.ramUsage < 15)) {
      database.recommendations.create({
        vmId: vm.id,
        vmName: vm.name,
        type: 'STOP_IDLE',
        category: 'IDLE_RESOURCES',
        priority: 'HIGH',
        currentCostMonthly: vm.monthlyCost,
        recommendedCostMonthly: 0,
        potentialSavingsMonthly: vm.monthlyCost,
        currentConfig: `${vm.cpuCores} vCPU / ${vm.ramGB} GB RAM (${vm.provider} ${vm.region})`,
        recommendedConfig: 'Stopped / Auto-Scheduled',
        reason: `VM has been idle with CPU < 5% and RAM < 15%. Stopping or auto-scheduling saves 100% of compute cost (₹${vm.monthlyCost.toLocaleString()}/mo).`,
        status: 'PENDING',
      });
      return;
    }

    // RULE 1 - LOW CPU (< 25%)
    if (vm.cpuUsage < 25 && vm.status === 'RUNNING') {
      const targetCores = Math.max(1, Math.floor(vm.cpuCores / 2));
      const targetRam = Math.max(2, Math.floor(vm.ramGB / 2));
      const targetMonthlyCost = Math.round(vm.monthlyCost * 0.55);
      const savings = vm.monthlyCost - targetMonthlyCost;

      database.recommendations.create({
        vmId: vm.id,
        vmName: vm.name,
        type: 'DOWNSIZE_VM',
        category: 'COST_SAVING',
        priority: 'HIGH',
        currentCostMonthly: vm.monthlyCost,
        recommendedCostMonthly: targetMonthlyCost,
        potentialSavingsMonthly: savings,
        currentConfig: `${vm.cpuCores} vCPU / ${vm.ramGB} GB RAM (${vm.provider})`,
        recommendedConfig: `${targetCores} vCPU / ${targetRam} GB RAM (${vm.provider})`,
        reason: `Average CPU load is ${vm.cpuUsage}%. Downsizing to ${targetCores} vCPU and ${targetRam} GB RAM cuts cost by ₹${savings.toLocaleString()}/mo while sustaining headroom.`,
        status: 'PENDING',
      });
      return;
    }

    // RULE 6 - HIGH CPU (> 85%)
    if (vm.cpuUsage > 85 && vm.status === 'RUNNING') {
      const targetCores = vm.cpuCores * 2;
      const targetRam = vm.ramGB * 2;
      const targetCost = Math.round(vm.monthlyCost * 1.6);

      database.recommendations.create({
        vmId: vm.id,
        vmName: vm.name,
        type: 'SCALE_UP',
        category: 'PERFORMANCE',
        priority: 'CRITICAL',
        currentCostMonthly: vm.monthlyCost,
        recommendedCostMonthly: targetCost,
        potentialSavingsMonthly: 0,
        currentConfig: `${vm.cpuCores} vCPU / ${vm.ramGB} GB RAM`,
        recommendedConfig: `${targetCores} vCPU / ${targetRam} GB RAM`,
        reason: `CRITICAL: CPU utilization is sustained at ${vm.cpuUsage}%. Bottlenecks detected; scale up to ${targetCores} vCPU to prevent service disruption.`,
        status: 'PENDING',
      });
      return;
    }

    // RULE 5 - STORAGE (< 30% storage usage and > 200GB)
    if (vm.storageUsage < 30 && vm.storageGB >= 200) {
      const targetDisk = Math.max(100, Math.round(vm.storageGB * 0.6));
      const diskSavings = Math.round((vm.storageGB - targetDisk) * 6); // ~₹6/GB/mo

      database.recommendations.create({
        vmId: vm.id,
        vmName: vm.name,
        type: 'OPTIMIZE_STORAGE',
        category: 'PERFORMANCE',
        priority: 'MEDIUM',
        currentCostMonthly: vm.monthlyCost,
        recommendedCostMonthly: Math.max(500, vm.monthlyCost - diskSavings),
        potentialSavingsMonthly: diskSavings,
        currentConfig: `${vm.storageGB} GB Disk Volume`,
        recommendedConfig: `${targetDisk} GB Optimized Volume`,
        reason: `Storage utilization is only ${vm.storageUsage}%. Reclaiming ${vm.storageGB - targetDisk} GB of unattached snapshot space saves ₹${diskSavings.toLocaleString()}/mo.`,
        status: 'PENDING',
      });
      return;
    }

    // RULE 4 - HIGH COST (> ₹8,000/mo and running)
    if (vm.monthlyCost >= 8000 && vm.status === 'RUNNING') {
      const targetCost = Math.round(vm.monthlyCost * 0.60); // 40% savings with 1-Yr Savings Plan
      const savings = vm.monthlyCost - targetCost;

      database.recommendations.create({
        vmId: vm.id,
        vmName: vm.name,
        type: 'HIGH_COST',
        category: 'COST_SAVING',
        priority: 'HIGH',
        currentCostMonthly: vm.monthlyCost,
        recommendedCostMonthly: targetCost,
        potentialSavingsMonthly: savings,
        currentConfig: `On-Demand Hourly Billing (${vm.name})`,
        recommendedConfig: `1-Year Committed Use Discount (CUD)`,
        reason: `High steady-state spend (₹${vm.monthlyCost.toLocaleString()}/mo). Committing to a 1-Year Savings Plan reduces monthly cost by ₹${savings.toLocaleString()}.`,
        status: 'PENDING',
      });
      return;
    }

    // RULE 2 - LOW RAM (< 30%)
    if (vm.ramUsage < 30 && vm.ramGB >= 16 && vm.status === 'RUNNING') {
      const targetRam = Math.floor(vm.ramGB * 0.5);
      const savings = Math.round(vm.monthlyCost * 0.25);

      database.recommendations.create({
        vmId: vm.id,
        vmName: vm.name,
        type: 'REDUCE_RAM',
        category: 'COST_SAVING',
        priority: 'MEDIUM',
        currentCostMonthly: vm.monthlyCost,
        recommendedCostMonthly: vm.monthlyCost - savings,
        potentialSavingsMonthly: savings,
        currentConfig: `${vm.ramGB} GB RAM Memory`,
        recommendedConfig: `${targetRam} GB RAM Memory`,
        reason: `RAM memory usage averages ${vm.ramUsage}%. Reducing memory allocation saves ₹${savings.toLocaleString()}/month with zero performance impact.`,
        status: 'PENDING',
      });
    }
  });

  return database.recommendations.findMany('PENDING');
}

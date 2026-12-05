import { prisma } from '../db/prisma';
import { CostRecordEntity, VMEntity } from '../db/database';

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

export interface BillingSummary {
  totalPendingAmount: number;
  totalBilledAmount: number;
  totalActiveVMs: number;
  totalActiveUsageHours: number;
  projectedMonthlySpend: number;
  vmBreakdown: VmUsageSummary[];
  pendingRecordsCount: number;
}

export class UsageBillingService {
  /**
   * Calculate active resource time (in hours) for a VM based on status & uptime telemetry.
   */
  calculateActiveHours(vm: VMEntity): number {
    if (vm.status === 'STOPPED') {
      return 0;
    }

    const uptimeStr = vm.uptime || '1 hr';
    let totalHours = 1.0;

    const daysMatch = uptimeStr.match(/(\d+(?:\.\d+)?)\s*day/i);
    const hrsMatch = uptimeStr.match(/(\d+(?:\.\d+)?)\s*hr/i);
    const minsMatch = uptimeStr.match(/(\d+(?:\.\d+)?)\s*min/i);

    if (daysMatch) {
      totalHours += parseFloat(daysMatch[1]) * 24;
    }
    if (hrsMatch) {
      totalHours += parseFloat(hrsMatch[1]);
    }
    if (minsMatch) {
      totalHours += parseFloat(minsMatch[1]) / 60;
    }

    if (vm.createdAt) {
      const createdTime = new Date(vm.createdAt).getTime();
      const now = new Date().getTime();
      const diffHours = Math.max(0.1, (now - createdTime) / (1000 * 60 * 60));
      totalHours = Math.max(totalHours, diffHours);
    }

    return Math.round(totalHours * 100) / 100;
  }

  /**
   * Calculate charge based on active usage hours and VM hourly rate.
   */
  calculatePendingCharge(activeHours: number, hourlyCost: number): number {
    return Math.round(activeHours * hourlyCost * 100) / 100;
  }

  /**
   * Synchronize active usage hours and store/update pending charges in the CostRecord model.
   */
  async processActiveVmUsageCharges(): Promise<CostRecordEntity[]> {
    const vms = await prisma.vM.findMany();
    const updatedRecords: CostRecordEntity[] = [];

    for (const vm of vms) {
      const activeHours = this.calculateActiveHours(vm);
      const pendingCharge = this.calculatePendingCharge(activeHours, vm.hourlyCost);
      const dailyCost = Math.round(vm.hourlyCost * 24 * 100) / 100;
      const monthlyCost = Math.round(vm.hourlyCost * 730 * 100) / 100;

      const existingPendingRecords = await prisma.costRecord.findMany({
        where: { vmId: vm.id, status: 'PENDING' },
      });

      if (existingPendingRecords && existingPendingRecords.length > 0) {
        const recordToUpdate = existingPendingRecords[0];
        const updated = await prisma.costRecord.update({
          where: { id: recordToUpdate.id },
          data: {
            vmName: vm.name,
            provider: vm.provider,
            region: vm.region,
            hourlyCost: vm.hourlyCost,
            dailyCost,
            monthlyCost,
            activeHours,
            chargedAmount: pendingCharge,
            billingPeriodEnd: new Date().toISOString() as any,
          },
        });
        if (updated) updatedRecords.push(updated);
      } else {
        const nowIso = new Date().toISOString();
        const newRecord = await prisma.costRecord.create({
          data: {
            vmId: vm.id,
            vmName: vm.name,
            provider: vm.provider,
            region: vm.region,
            hourlyCost: vm.hourlyCost,
            dailyCost,
            monthlyCost,
            activeHours,
            chargedAmount: pendingCharge,
            status: 'PENDING',
            billingPeriodStart: nowIso as any,
            billingPeriodEnd: nowIso as any,
          },
        });
        if (newRecord) updatedRecords.push(newRecord);
      }
    }

    return updatedRecords;
  }

  /**
   * Retrieve all pending cost records.
   */
  async getPendingCharges(vmId?: string): Promise<CostRecordEntity[]> {
    return prisma.costRecord.findMany({
      where: {
        ...(vmId ? { vmId } : {}),
        status: 'PENDING',
      },
      orderBy: { recordedAt: 'desc' },
    });
  }

  /**
   * Finalize pending charge by marking as BILLED or PAID.
   */
  async markChargesBilled(costRecordId: string, status: 'BILLED' | 'PAID' = 'BILLED'): Promise<CostRecordEntity | null> {
    return prisma.costRecord.update({
      where: { id: costRecordId },
      data: { status },
    });
  }

  /**
   * Get complete billing summary containing active hours, pending charges, and projected spend.
   */
  async getBillingSummary(): Promise<BillingSummary> {
    await this.processActiveVmUsageCharges();

    const allRecords = await prisma.costRecord.findMany();
    const vms = await prisma.vM.findMany();

    const pendingRecords = allRecords.filter((r) => r.status === 'PENDING');
    const billedRecords = allRecords.filter((r) => r.status === 'BILLED' || r.status === 'PAID');

    const totalPendingAmount = Math.round(pendingRecords.reduce((sum, r) => sum + (r.chargedAmount || 0), 0) * 100) / 100;
    const totalBilledAmount = Math.round(billedRecords.reduce((sum, r) => sum + (r.chargedAmount || 0), 0) * 100) / 100;

    const activeVMs = vms.filter((v) => v.status === 'RUNNING' || v.status === 'WARNING' || v.status === 'CRITICAL');
    const totalActiveUsageHours = pendingRecords.reduce((sum, r) => sum + (r.activeHours || 0), 0);

    const projectedMonthlySpend = Math.round(
      vms.reduce((sum, v) => sum + (v.status !== 'STOPPED' ? v.hourlyCost * 730 : 0), 0) * 100
    ) / 100;

    const vmBreakdown: VmUsageSummary[] = vms.map((vm) => {
      const pendingRecord = pendingRecords.find((r) => r.vmId === vm.id);
      const activeHours = pendingRecord ? pendingRecord.activeHours || 0 : this.calculateActiveHours(vm);
      const pendingCharge = pendingRecord ? pendingRecord.chargedAmount || 0 : this.calculatePendingCharge(activeHours, vm.hourlyCost);

      return {
        vmId: vm.id,
        vmName: vm.name,
        provider: vm.provider,
        region: vm.region,
        status: vm.status,
        hourlyCost: vm.hourlyCost,
        activeHours,
        hourlyRate: vm.hourlyCost,
        pendingCharge,
        lastUpdated: pendingRecord ? pendingRecord.recordedAt : new Date().toISOString(),
      };
    });

    return {
      totalPendingAmount,
      totalBilledAmount,
      totalActiveVMs: activeVMs.length,
      totalActiveUsageHours: Math.round(totalActiveUsageHours * 10) / 10,
      projectedMonthlySpend,
      vmBreakdown,
      pendingRecordsCount: pendingRecords.length,
    };
  }
}

export const billingService = new UsageBillingService();

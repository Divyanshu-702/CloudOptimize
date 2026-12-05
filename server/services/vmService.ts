import { prisma } from '../db/prisma';
import { VMEntity } from '../db/database';

export interface CreateVmInput {
  name: string;
  provider?: 'AWS' | 'GCP' | 'Azure' | 'DigitalOcean';
  region?: string;
  operatingSystem?: string;
  cpuCores?: number;
  ramGB?: number;
  storageGB?: number;
  hourlyCost?: number;
  status?: 'RUNNING' | 'STOPPED' | 'WARNING' | 'CRITICAL';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  cpuUsage?: number;
  ramUsage?: number;
  storageUsage?: number;
}

export interface UpdateVmInput {
  name?: string;
  provider?: 'AWS' | 'GCP' | 'Azure' | 'DigitalOcean';
  region?: string;
  operatingSystem?: string;
  cpuCores?: number;
  ramGB?: number;
  storageGB?: number;
  hourlyCost?: number;
  status?: 'RUNNING' | 'STOPPED' | 'WARNING' | 'CRITICAL';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  cpuUsage?: number;
  ramUsage?: number;
  storageUsage?: number;
}

export class VMService {
  /**
   * Retrieve all Virtual Machines with optional filtering by search, status, provider, and priority.
   * Integrates with Prisma Client findMany.
   */
  async getAllVMs(filters?: { search?: string; status?: string; provider?: string; priority?: string }) {
    const { search, status, provider, priority } = filters || {};

    let vms: VMEntity[];

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      vms = await prisma.vM.findMany({
        where: {
          OR: [
            { name: { contains: q } },
            { provider: { contains: q } },
            { region: { contains: q } },
            { ipAddress: { contains: q } },
          ],
        },
      });
    } else {
      vms = await prisma.vM.findMany();
    }

    if (status && status !== 'ALL') {
      vms = vms.filter((v) => v.status === status.toUpperCase());
    }

    if (provider && provider !== 'ALL') {
      vms = vms.filter((v) => v.provider === provider);
    }

    if (priority && priority !== 'ALL') {
      vms = vms.filter((v) => v.priority === priority.toUpperCase());
    }

    // Attach pending optimization recommendations if available
    const recs = await prisma.optimizationRecommendation.findMany({
      where: { status: 'PENDING' },
    });

    const vmsWithMeta = vms.map((v) => {
      const rec = recs.find((r) => r.vmId === v.id);
      return {
        ...v,
        hasRecommendation: !!rec,
        recommendation: rec || null,
      };
    });

    return vmsWithMeta;
  }

  /**
   * Retrieve a single Virtual Machine by ID with historical metrics and recommendation data.
   */
  async getVMById(id: string) {
    const vm = await prisma.vM.findUnique({
      where: { id },
      include: { metrics: true, recommendations: true },
    });

    if (!vm) {
      return null;
    }

    const metrics = await prisma.vMMetric.findMany({
      where: { vmId: id },
      take: 24,
      orderBy: { timestamp: 'desc' },
    });

    const pendingRecs = await prisma.optimizationRecommendation.findMany({
      where: { vmId: id, status: 'PENDING' },
    });

    return {
      ...vm,
      metrics,
      recommendation: pendingRecs[0] || null,
    };
  }

  /**
   * Create a new Virtual Machine instance using Prisma Client.
   */
  async createVM(input: CreateVmInput, user?: { name: string; role: string }) {
    const costNum = input.hourlyCost !== undefined ? Number(input.hourlyCost) : 8.5;
    const monthlyCost = Math.round(costNum * 24 * 30);
    const ipAddress = `10.0.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;

    const newVM = await prisma.vM.create({
      data: {
        name: input.name.trim(),
        provider: input.provider || 'AWS',
        region: input.region || 'ap-south-1 (Mumbai)',
        operatingSystem: input.operatingSystem || 'Ubuntu 22.04 LTS',
        cpuCores: Number(input.cpuCores) || 4,
        ramGB: Number(input.ramGB) || 16,
        storageGB: Number(input.storageGB) || 250,
        cpuUsage: Number(input.cpuUsage) || 45,
        ramUsage: Number(input.ramUsage) || 50,
        storageUsage: Number(input.storageUsage) || 35,
        hourlyCost: costNum,
        monthlyCost,
        status: input.status || 'RUNNING',
        priority: input.priority || 'MEDIUM',
        ipAddress,
        uptime: input.status === 'STOPPED' ? '0 hrs (Stopped)' : '1 hr',
      },
    });

    // Record activity log
    await prisma.activityLog.create({
      data: {
        vmId: newVM.id,
        vmName: newVM.name,
        action: 'VM Created',
        previousState: 'N/A',
        newState: newVM.status,
        user: user ? `${user.name} (${user.role})` : 'System',
        status: 'SUCCESS',
        details: `Provisioned new ${newVM.provider} instance in ${newVM.region} at ₹${newVM.hourlyCost}/hr`,
      },
    });

    // Dispatch system notification
    await prisma.notification.create({
      data: {
        title: 'New Virtual Machine Provisioned',
        message: `${newVM.name} was successfully created in ${newVM.region}.`,
        type: 'SYSTEM',
        read: false,
        link: `/vms/${newVM.id}`,
      },
    });

    return newVM;
  }

  /**
   * Update an existing Virtual Machine configuration using Prisma Client.
   */
  async updateVM(id: string, input: UpdateVmInput, user?: { name: string; role: string }) {
    const existing = await prisma.vM.findUnique({ where: { id } });
    if (!existing) {
      return null;
    }

    const { hourlyCost, ...otherFields } = input;
    let monthlyCost = existing.monthlyCost;

    if (hourlyCost !== undefined) {
      monthlyCost = Math.round(Number(hourlyCost) * 24 * 30);
    }

    const updated = await prisma.vM.update({
      where: { id },
      data: {
        ...otherFields,
        ...(hourlyCost !== undefined ? { hourlyCost: Number(hourlyCost), monthlyCost } : {}),
      },
    });

    // Record activity log
    await prisma.activityLog.create({
      data: {
        vmId: existing.id,
        vmName: existing.name,
        action: 'VM Updated',
        previousState: `${existing.cpuCores}vCPU / ₹${existing.hourlyCost}/hr`,
        newState: `${updated?.cpuCores}vCPU / ₹${updated?.hourlyCost}/hr`,
        user: user ? `${user.name} (${user.role})` : 'System',
        status: 'SUCCESS',
        details: `Updated VM specifications and parameters`,
      },
    });

    return updated;
  }

  /**
   * Delete a Virtual Machine using Prisma Client.
   */
  async deleteVM(id: string, user?: { name: string; role: string }) {
    const existing = await prisma.vM.findUnique({ where: { id } });
    if (!existing) {
      return null;
    }

    await prisma.vM.delete({ where: { id } });

    // Record activity log
    await prisma.activityLog.create({
      data: {
        vmName: existing.name,
        action: 'VM Deleted',
        previousState: existing.status,
        newState: 'Decommissioned',
        user: user ? `${user.name} (${user.role})` : 'System',
        status: 'SUCCESS',
        details: `Decommissioned instance ${existing.name}`,
      },
    });

    // Create deletion alert notification
    await prisma.notification.create({
      data: {
        title: 'VM Decommissioned',
        message: `${existing.name} has been removed from cloud infrastructure.`,
        type: 'VM_ALERT',
        read: false,
      },
    });

    return existing;
  }

  /**
   * Power on an existing Virtual Machine.
   */
  async startVM(id: string, user?: { name: string; role: string }) {
    const existing = await prisma.vM.findUnique({ where: { id } });
    if (!existing) {
      return null;
    }

    const updated = await prisma.vM.update({
      where: { id },
      data: {
        status: 'RUNNING',
        uptime: '1 hr',
        cpuUsage: Math.max(25, existing.cpuUsage),
        ramUsage: Math.max(30, existing.ramUsage),
      },
    });

    await prisma.activityLog.create({
      data: {
        vmId: existing.id,
        vmName: existing.name,
        action: 'VM Started',
        previousState: existing.status,
        newState: 'RUNNING',
        user: user ? `${user.name} (${user.role})` : 'System',
        status: 'SUCCESS',
        details: 'Started virtual machine instance',
      },
    });

    return updated;
  }

  /**
   * Power down an existing Virtual Machine.
   */
  async stopVM(id: string, user?: { name: string; role: string }) {
    const existing = await prisma.vM.findUnique({ where: { id } });
    if (!existing) {
      return null;
    }

    const updated = await prisma.vM.update({
      where: { id },
      data: {
        status: 'STOPPED',
        uptime: '0 hrs (Stopped)',
        cpuUsage: 0,
        ramUsage: 0,
      },
    });

    await prisma.activityLog.create({
      data: {
        vmId: existing.id,
        vmName: existing.name,
        action: 'VM Stopped',
        previousState: existing.status,
        newState: 'STOPPED',
        user: user ? `${user.name} (${user.role})` : 'System',
        status: 'SUCCESS',
        details: 'Powered down virtual machine instance',
      },
    });

    return updated;
  }
}

export const vmService = new VMService();

import { prisma } from '../db/prisma';
import { ResourceScheduleEntity, VMEntity } from '../db/database';
import { vmService } from './vmService';

export interface CreateScheduleInput {
  vmId: string;
  name?: string;
  scheduleType?: 'NIGHTLY_SHUTDOWN' | 'WEEKEND_OFF' | 'BUSINESS_HOURS_ONLY' | 'CUSTOM';
  stopTime?: string; // "19:00"
  startTime?: string; // "07:00"
  daysOfWeek?: string; // "MON,TUE,WED,THU,FRI"
  timezone?: string;
}

export class ResourceSchedulerService {
  /**
   * Calculate projected monthly financial savings when a VM is powered down during off-hours.
   */
  calculateMonthlySavings(
    hourlyCost: number,
    scheduleType: string = 'NIGHTLY_SHUTDOWN'
  ): number {
    let offHoursPerMonth = 0;

    switch (scheduleType) {
      case 'NIGHTLY_SHUTDOWN':
        // 12 off-hours per weekday (12 * 22 = 264) + full weekends (48 * 4.33 = 208) = ~472 off-hours
        offHoursPerMonth = 472;
        break;
      case 'WEEKEND_OFF':
        // 48 off-hours per weekend * 4.33 weeks = ~208 off-hours
        offHoursPerMonth = 208;
        break;
      case 'BUSINESS_HOURS_ONLY':
        // Running only 08:00 to 18:00 (10 hrs/day) = 14 off-hours/day * 22 + 208 = ~516 off-hours
        offHoursPerMonth = 516;
        break;
      default:
        offHoursPerMonth = 300;
        break;
    }

    return Math.round(offHoursPerMonth * hourlyCost * 100) / 100;
  }

  /**
   * Get all schedules or filter by VM ID.
   */
  async getSchedules(vmId?: string): Promise<ResourceScheduleEntity[]> {
    return prisma.resourceSchedule.findMany({
      where: vmId ? { vmId } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get a single schedule by ID.
   */
  async getScheduleById(id: string): Promise<ResourceScheduleEntity | null> {
    return prisma.resourceSchedule.findUnique({ where: { id } });
  }

  /**
   * Create a new automated resource schedule for a VM.
   */
  async createSchedule(input: CreateScheduleInput): Promise<ResourceScheduleEntity> {
    const vm = await prisma.vM.findUnique({ where: { id: input.vmId } });
    if (!vm) {
      throw new Error(`VM with ID ${input.vmId} not found`);
    }

    const type = input.scheduleType || 'NIGHTLY_SHUTDOWN';
    const name = input.name || `${vm.name} - ${type.replace(/_/g, ' ')}`;
    const stopTime = input.stopTime || '19:00';
    const startTime = input.startTime || '07:00';
    const daysOfWeek = input.daysOfWeek || 'MON,TUE,WED,THU,FRI';
    const timezone = input.timezone || 'Asia/Kolkata';

    const estimatedMonthlySavings = this.calculateMonthlySavings(vm.hourlyCost, type);

    const now = new Date();
    const nextRunAction = 'STOP';
    const nextRunTime = new Date(now.getTime() + 60 * 60 * 1000).toISOString();

    const newSchedule = await prisma.resourceSchedule.create({
      data: {
        vmId: vm.id,
        vmName: vm.name,
        name,
        scheduleType: type,
        stopTime,
        startTime,
        daysOfWeek,
        timezone,
        status: 'ACTIVE',
        estimatedMonthlySavings,
        nextRunAction,
        nextRunTime: nextRunTime as any,
      },
    });

    return newSchedule;
  }

  /**
   * Update an existing schedule (e.g. toggle status, change times).
   */
  async updateSchedule(
    id: string,
    updates: Partial<ResourceScheduleEntity>
  ): Promise<ResourceScheduleEntity | null> {
    const existing = await prisma.resourceSchedule.findUnique({ where: { id } });
    if (!existing) return null;

    let savings = existing.estimatedMonthlySavings;
    if (updates.scheduleType || updates.vmId) {
      const vmId = updates.vmId || existing.vmId;
      const vm = await prisma.vM.findUnique({ where: { id: vmId } });
      if (vm) {
        savings = this.calculateMonthlySavings(
          vm.hourlyCost,
          updates.scheduleType || existing.scheduleType
        );
      }
    }

    return prisma.resourceSchedule.update({
      where: { id },
      data: {
        ...updates,
        estimatedMonthlySavings: savings,
      },
    });
  }

  /**
   * Delete a schedule.
   */
  async deleteSchedule(id: string): Promise<boolean> {
    return prisma.resourceSchedule.delete({ where: { id } });
  }

  /**
   * Evaluate active schedules against current time and perform automated VM shutdowns/startups.
   */
  async evaluateAndExecuteSchedules(): Promise<{
    evaluatedCount: number;
    actionsTaken: Array<{ scheduleId: string; vmId: string; action: string; result: string }>;
  }> {
    const activeSchedules = await prisma.resourceSchedule.findMany({
      where: { status: 'ACTIVE' },
    });

    const actionsTaken: Array<{
      scheduleId: string;
      vmId: string;
      action: string;
      result: string;
    }> = [];

    const now = new Date();
    const currentHour = now.getHours();
    const currentDay = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][now.getDay()];

    for (const schedule of activeSchedules) {
      try {
        const vm = await prisma.vM.findUnique({ where: { id: schedule.vmId } });
        if (!vm) continue;

        const stopHour = parseInt(schedule.stopTime.split(':')[0], 10) || 19;
        const startHour = parseInt(schedule.startTime.split(':')[0], 10) || 7;
        const activeDays = schedule.daysOfWeek.split(',').map((d: string) => d.trim().toUpperCase());

        const isOffHoursDay = !activeDays.includes(currentDay);
        const isNightTime = currentHour >= stopHour || currentHour < startHour;
        const shouldBeOff = isOffHoursDay || isNightTime;

        if (shouldBeOff && (vm.status === 'RUNNING' || vm.status === 'WARNING')) {
          // Execute automated shutdown
          await vmService.stopVM(vm.id, { name: 'System Scheduler Engine', role: 'AUTOMATION' });
          await prisma.activityLog.create({
            data: {
              vmId: vm.id,
              vmName: vm.name,
              action: 'VM Stopped (Automated Schedule)',
              previousState: 'RUNNING',
              newState: 'STOPPED',
              user: 'System Scheduler Engine',
              status: 'SUCCESS',
              details: `Executed scheduled shutdown rule "${schedule.name}" at ${schedule.stopTime}`,
            },
          });

          await prisma.resourceSchedule.update({
            where: { id: schedule.id },
            data: {
              lastExecutedAt: now.toISOString() as any,
              nextRunAction: 'START',
              nextRunTime: new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString() as any,
            },
          });

          actionsTaken.push({
            scheduleId: schedule.id,
            vmId: vm.id,
            action: 'STOP',
            result: `VM ${vm.name} shut down by schedule ${schedule.name}`,
          });
        } else if (!shouldBeOff && vm.status === 'STOPPED') {
          // Execute automated startup
          await vmService.startVM(vm.id, { name: 'System Scheduler Engine', role: 'AUTOMATION' });
          await prisma.activityLog.create({
            data: {
              vmId: vm.id,
              vmName: vm.name,
              action: 'VM Started (Automated Schedule)',
              previousState: 'STOPPED',
              newState: 'RUNNING',
              user: 'System Scheduler Engine',
              status: 'SUCCESS',
              details: `Executed scheduled startup rule "${schedule.name}" at ${schedule.startTime}`,
            },
          });

          await prisma.resourceSchedule.update({
            where: { id: schedule.id },
            data: {
              lastExecutedAt: now.toISOString() as any,
              nextRunAction: 'STOP',
              nextRunTime: new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString() as any,
            },
          });

          actionsTaken.push({
            scheduleId: schedule.id,
            vmId: vm.id,
            action: 'START',
            result: `VM ${vm.name} started by schedule ${schedule.name}`,
          });
        }
      } catch (err: any) {
        console.error(`Error evaluating schedule ${schedule.id}:`, err);
      }
    }

    return {
      evaluatedCount: activeSchedules.length,
      actionsTaken,
    };
  }

  /**
   * Get total estimated monthly savings across all active schedules.
   */
  async getSchedulerSummary() {
    const schedules = await prisma.resourceSchedule.findMany();
    const activeSchedules = schedules.filter((s) => s.status === 'ACTIVE');
    const totalActiveSavings = activeSchedules.reduce(
      (sum, s) => sum + (s.estimatedMonthlySavings || 0),
      0
    );

    return {
      totalSchedules: schedules.length,
      activeSchedulesCount: activeSchedules.length,
      pausedSchedulesCount: schedules.length - activeSchedules.length,
      totalProjectedMonthlySavings: Math.round(totalActiveSavings * 100) / 100,
      schedules,
    };
  }
}

export const schedulerService = new ResourceSchedulerService();

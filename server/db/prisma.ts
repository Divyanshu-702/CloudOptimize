import { database, VMEntity, UserEntity, VMMetricEntity, OptimizationRecommendationEntity, ActivityLogEntity, NotificationEntity, ReportEntity, CostRecordEntity, OptimizationActionEntity, ResourceScheduleEntity } from './database';

/**
 * Prisma Client Integration Layer
 * Provides standard Prisma Client CRUD operations backed by the active database.
 */
export class PrismaClient {
  public vM = {
    findMany: async (args?: {
      where?: {
        id?: string;
        provider?: string;
        status?: string;
        priority?: string;
        name?: { contains?: string };
        OR?: Array<{
          name?: { contains?: string };
          provider?: { contains?: string };
          region?: { contains?: string };
          ipAddress?: { contains?: string };
        }>;
      };
      orderBy?: { [key: string]: 'asc' | 'desc' };
      include?: {
        metrics?: boolean;
        recommendations?: boolean;
      };
    }): Promise<VMEntity[]> => {
      let vms = [...database.vms.findMany()];

      if (args?.where) {
        const { where } = args;
        if (where.id) {
          vms = vms.filter((v) => v.id === where.id);
        }
        if (where.status && where.status !== 'ALL') {
          vms = vms.filter((v) => v.status === where.status);
        }
        if (where.provider && where.provider !== 'ALL') {
          vms = vms.filter((v) => v.provider === where.provider);
        }
        if (where.priority && where.priority !== 'ALL') {
          vms = vms.filter((v) => v.priority === where.priority);
        }
        if (where.name?.contains) {
          const q = where.name.contains.toLowerCase();
          vms = vms.filter((v) => v.name.toLowerCase().includes(q));
        }
        if (where.OR && where.OR.length > 0) {
          vms = vms.filter((v) => {
            return where.OR!.some((clause) => {
              if (clause.name?.contains && v.name.toLowerCase().includes(clause.name.contains.toLowerCase())) return true;
              if (clause.provider?.contains && v.provider.toLowerCase().includes(clause.provider.contains.toLowerCase())) return true;
              if (clause.region?.contains && v.region.toLowerCase().includes(clause.region.contains.toLowerCase())) return true;
              if (clause.ipAddress?.contains && v.ipAddress.includes(clause.ipAddress.contains)) return true;
              return false;
            });
          });
        }
      }

      if (args?.orderBy) {
        const [sortKey, sortDir] = Object.entries(args.orderBy)[0] || [];
        if (sortKey) {
          vms.sort((a: any, b: any) => {
            const valA = a[sortKey];
            const valB = b[sortKey];
            if (valA < valB) return sortDir === 'asc' ? -1 : 1;
            if (valA > valB) return sortDir === 'asc' ? 1 : -1;
            return 0;
          });
        }
      }

      return vms;
    },

    findUnique: async (args: {
      where: { id: string };
      include?: { metrics?: boolean; recommendations?: boolean };
    }): Promise<VMEntity | null> => {
      const vm = database.vms.findById(args.where.id);
      return vm || null;
    },

    findFirst: async (args?: {
      where?: { id?: string; name?: string };
    }): Promise<VMEntity | null> => {
      const vms = database.vms.findMany();
      if (!args?.where) return vms[0] || null;
      if (args.where.id) return vms.find((v) => v.id === args.where!.id) || null;
      if (args.where.name) return vms.find((v) => v.name === args.where!.name) || null;
      return vms[0] || null;
    },

    create: async (args: {
      data: Omit<VMEntity, 'id' | 'createdAt' | 'updatedAt'>;
    }): Promise<VMEntity> => {
      return database.vms.create(args.data);
    },

    update: async (args: {
      where: { id: string };
      data: Partial<Omit<VMEntity, 'id' | 'createdAt' | 'updatedAt'>>;
    }): Promise<VMEntity | null> => {
      return database.vms.update(args.where.id, args.data);
    },

    delete: async (args: {
      where: { id: string };
    }): Promise<VMEntity | null> => {
      const existing = database.vms.findById(args.where.id);
      if (!existing) return null;
      database.vms.delete(args.where.id);
      return existing;
    },

    count: async (args?: {
      where?: { status?: string; provider?: string };
    }): Promise<number> => {
      let vms = database.vms.findMany();
      if (args?.where?.status) {
        vms = vms.filter((v) => v.status === args.where!.status);
      }
      if (args?.where?.provider) {
        vms = vms.filter((v) => v.provider === args.where!.provider);
      }
      return vms.length;
    },
  };

  public vMMetric = {
    findMany: async (args?: {
      where?: { vmId?: string };
      take?: number;
      orderBy?: { timestamp?: 'asc' | 'desc' };
    }): Promise<VMMetricEntity[]> => {
      if (args?.where?.vmId) {
        return database.metrics.findByVmId(args.where.vmId, args.take || 24);
      }
      return database.data.vmMetrics;
    },
    create: async (args: { data: Omit<VMMetricEntity, 'id' | 'timestamp'> & { timestamp?: string } }): Promise<VMMetricEntity> => {
      return database.metrics.create({
        ...args.data,
        timestamp: args.data.timestamp || new Date().toISOString(),
      });
    },
  };

  public optimizationRecommendation = {
    findMany: async (args?: {
      where?: { vmId?: string; status?: string; priority?: string };
    }): Promise<OptimizationRecommendationEntity[]> => {
      let recs = database.recommendations.findMany(args?.where?.status);
      if (args?.where?.vmId) {
        recs = recs.filter((r) => r.vmId === args.where!.vmId);
      }
      if (args?.where?.priority) {
        recs = recs.filter((r) => r.priority === args.where!.priority);
      }
      return recs;
    },
    findUnique: async (args: { where: { id: string } }): Promise<OptimizationRecommendationEntity | null> => {
      return database.recommendations.findById(args.where.id) || null;
    },
    update: async (args: {
      where: { id: string };
      data: Partial<OptimizationRecommendationEntity>;
    }): Promise<OptimizationRecommendationEntity | null> => {
      return database.recommendations.update(args.where.id, args.data);
    },
  };

  public optimizationAction = {
    create: async (args: { data: Omit<OptimizationActionEntity, 'id' | 'executedAt'> }): Promise<OptimizationActionEntity> => {
      return database.actions.create(args.data);
    },
  };

  public user = {
    findUnique: async (args: { where: { email?: string; id?: string } }): Promise<UserEntity | null> => {
      if (args.where.id) return database.users.findById(args.where.id) || null;
      if (args.where.email) return database.users.findByEmail(args.where.email) || null;
      return null;
    },
    findMany: async (): Promise<UserEntity[]> => {
      return database.users.findMany();
    },
    create: async (args: { data: Omit<UserEntity, 'id' | 'createdAt' | 'updatedAt'> }): Promise<UserEntity> => {
      return database.users.create(args.data);
    },
    update: async (args: { where: { id: string }; data: Partial<UserEntity> }): Promise<UserEntity | null> => {
      return database.users.update(args.where.id, args.data);
    },
    delete: async (args: { where: { id: string } }): Promise<UserEntity | null> => {
      const user = database.users.findById(args.where.id);
      if (!user) return null;
      database.users.delete(args.where.id);
      return user;
    },
  };

  public activityLog = {
    create: async (args: { data: Omit<ActivityLogEntity, 'id' | 'timestamp'> }): Promise<ActivityLogEntity> => {
      return database.activityLogs.create(args.data);
    },
    findMany: async (): Promise<ActivityLogEntity[]> => {
      return database.activityLogs.findMany();
    },
  };

  public notification = {
    create: async (args: { data: Omit<NotificationEntity, 'id' | 'createdAt'> }): Promise<NotificationEntity> => {
      return database.notifications.create(args.data);
    },
    findMany: async (args?: {
      where?: { type?: string };
      orderBy?: Record<string, 'asc' | 'desc'>;
    }): Promise<NotificationEntity[]> => {
      let notifs = database.notifications.findMany();
      if (args?.where?.type) {
        notifs = notifs.filter((n) => n.type === args.where?.type);
      }
      return notifs;
    },
    update: async (args: { where: { id: string }; data: { read: boolean } }): Promise<NotificationEntity | null> => {
      return database.notifications.markRead(args.where.id) || null;
    },
  };

  public report = {
    findMany: async (): Promise<ReportEntity[]> => {
      return database.reports.findMany();
    },
    findById: async (id: string): Promise<ReportEntity | null> => {
      return database.reports.findById(id) || null;
    },
  };

  public costRecord = {
    findMany: async (args?: {
      where?: { vmId?: string; status?: string };
      orderBy?: { [key: string]: 'asc' | 'desc' };
    }): Promise<CostRecordEntity[]> => {
      let records = database.costRecords.findMany(args?.where);
      if (args?.orderBy) {
        const key = Object.keys(args.orderBy)[0] as keyof CostRecordEntity;
        const dir = args.orderBy[key];
        records = [...records].sort((a: any, b: any) => {
          if (dir === 'asc') return a[key] > b[key] ? 1 : -1;
          return a[key] < b[key] ? 1 : -1;
        });
      }
      return records;
    },
    findUnique: async (args: { where: { id: string } }): Promise<CostRecordEntity | null> => {
      return database.costRecords.findById(args.where.id) || null;
    },
    create: async (args: { data: Omit<CostRecordEntity, 'id' | 'recordedAt'> }): Promise<CostRecordEntity> => {
      return database.costRecords.create(args.data);
    },
    update: async (args: {
      where: { id: string };
      data: Partial<CostRecordEntity>;
    }): Promise<CostRecordEntity | null> => {
      return database.costRecords.update(args.where.id, args.data);
    },
  };

  public resourceSchedule = {
    findMany: async (args?: {
      where?: { vmId?: string; status?: string };
      orderBy?: Record<string, 'asc' | 'desc'>;
    }): Promise<ResourceScheduleEntity[]> => {
      let items = database.resourceSchedules.findMany(args?.where);
      if (args?.orderBy) {
        const key = Object.keys(args.orderBy)[0] as keyof ResourceScheduleEntity;
        const dir = args.orderBy[key];
        items = [...items].sort((a: any, b: any) => {
          if (dir === 'asc') return a[key] > b[key] ? 1 : -1;
          return a[key] < b[key] ? 1 : -1;
        });
      }
      return items;
    },
    findUnique: async (args: { where: { id: string } }): Promise<ResourceScheduleEntity | null> => {
      return database.resourceSchedules.findById(args.where.id) || null;
    },
    create: async (args: {
      data: Omit<ResourceScheduleEntity, 'id' | 'createdAt' | 'updatedAt'>;
    }): Promise<ResourceScheduleEntity> => {
      return database.resourceSchedules.create(args.data);
    },
    update: async (args: {
      where: { id: string };
      data: Partial<ResourceScheduleEntity>;
    }): Promise<ResourceScheduleEntity | null> => {
      return database.resourceSchedules.update(args.where.id, args.data);
    },
    delete: async (args: { where: { id: string } }): Promise<boolean> => {
      return database.resourceSchedules.delete(args.where.id);
    },
  };
}

// Export singleton prisma client instance
export const prisma = new PrismaClient();

// Re-export official generated PrismaClient and Enums from @prisma/client
export {
  PrismaClient as NativePrismaClient,
  Role as PrismaRole,
  VMStatus as PrismaVMStatus,
  VMPriority as PrismaVMPriority,
  RecommendationType as PrismaRecommendationType,
  RecommendationStatus as PrismaRecommendationStatus,
  NotificationType as PrismaNotificationType,
  ReportType as PrismaReportType,
  Prisma,
} from '@prisma/client';

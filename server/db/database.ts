import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'cloudoptimize_db.json');

// Ensure directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export interface UserEntity {
  id: string;
  name: string;
  email: string;
  password: string; // bcrypt hashed
  role: 'ADMIN' | 'MANAGER' | 'USER' | 'VIEWER';
  organization: string;
  status: 'ACTIVE' | 'DEACTIVATED';
  lastLogin?: string;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VMEntity {
  id: string;
  name: string;
  provider: 'AWS' | 'GCP' | 'Azure' | 'DigitalOcean';
  region: string;
  operatingSystem: string;
  cpuCores: number;
  ramGB: number;
  storageGB: number;
  cpuUsage: number;
  ramUsage: number;
  storageUsage: number;
  hourlyCost: number;
  monthlyCost: number;
  status: 'RUNNING' | 'STOPPED' | 'WARNING' | 'CRITICAL';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  ipAddress: string;
  uptime: string;
  createdAt: string;
  updatedAt: string;
}

export interface VMMetricEntity {
  id: string;
  vmId: string;
  cpuUsage: number;
  ramUsage: number;
  storageUsage: number;
  networkIn: number;
  networkOut: number;
  timestamp: string;
}

export interface OptimizationRecommendationEntity {
  id: string;
  vmId: string;
  vmName: string;
  type: 'DOWNSIZE_VM' | 'REDUCE_RAM' | 'STOP_IDLE' | 'HIGH_COST' | 'OPTIMIZE_STORAGE' | 'SCALE_UP';
  category: 'COST_SAVING' | 'PERFORMANCE' | 'IDLE_RESOURCES';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  currentCostMonthly: number;
  recommendedCostMonthly: number;
  potentialSavingsMonthly: number;
  currentConfig: string;
  recommendedConfig: string;
  reason: string;
  status: 'PENDING' | 'APPLIED' | 'IGNORED';
  createdAt: string;
  updatedAt: string;
}

export interface OptimizationActionEntity {
  id: string;
  vmId: string;
  vmName: string;
  actionType: string;
  previousConfig: string;
  newConfig: string;
  monthlySavings: number;
  executedBy: string;
  executedAt: string;
}

export interface CostRecordEntity {
  id: string;
  vmId: string;
  vmName: string;
  provider: string;
  region: string;
  hourlyCost: number;
  dailyCost: number;
  monthlyCost: number;
  activeHours?: number;
  chargedAmount?: number;
  status?: 'PENDING' | 'BILLED' | 'PAID' | 'CANCELLED';
  billingPeriodStart?: string;
  billingPeriodEnd?: string;
  recordedAt: string;
}

export interface ResourceScheduleEntity {
  id: string;
  vmId: string;
  vmName: string;
  name: string;
  scheduleType: 'NIGHTLY_SHUTDOWN' | 'WEEKEND_OFF' | 'BUSINESS_HOURS_ONLY' | 'CUSTOM';
  stopTime: string;
  startTime: string;
  daysOfWeek: string;
  timezone: string;
  status: 'ACTIVE' | 'PAUSED';
  estimatedMonthlySavings: number;
  lastExecutedAt?: string;
  nextRunAction?: 'STOP' | 'START';
  nextRunTime?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLogEntity {
  id: string;
  vmId?: string;
  vmName: string;
  action: string;
  previousState?: string;
  newState?: string;
  user: string;
  status: 'SUCCESS' | 'WARNING' | 'FAILED' | 'INFO';
  details?: string;
  timestamp: string;
}

export interface NotificationEntity {
  id: string;
  title: string;
  message: string;
  type: 'VM_ALERT' | 'COST_ALERT' | 'OPTIMIZATION' | 'SYSTEM' | 'SECURITY';
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface ReportEntity {
  id: string;
  title: string;
  type: 'MONTHLY_COST' | 'VM_UTILIZATION' | 'OPTIMIZATION' | 'SAVINGS' | 'INFRASTRUCTURE_HEALTH';
  summary: string;
  metricsJson: string;
  fileSize: string;
  generatedDate: string;
}

export interface EmailAlertLog {
  id: string;
  recipient: string;
  subject: string;
  bodyPreview: string;
  triggeredBy: 'WARNING_THRESHOLD' | 'CRITICAL_THRESHOLD' | 'EXCEEDED' | 'TEST_ALERT' | 'PER_VM_LIMIT';
  status: 'DELIVERED' | 'SIMULATED';
  timestamp: string;
}

export interface BudgetConfigEntity {
  id: string;
  name: string;
  monthlyThreshold: number;
  warningThresholdPercent: number;
  criticalThresholdPercent: number;
  status: 'NORMAL' | 'WARNING' | 'CRITICAL' | 'EXCEEDED';
  notifyEmail: boolean;
  alertEmail?: string;
  perVmThreshold?: number;
  emailFrequency?: 'IMMEDIATE' | 'DAILY_DIGEST';
  lastCheckedAt: string;
  updatedAt: string;
  recentAlertLogs?: EmailAlertLog[];
}

export interface DatabaseSchema {
  users: UserEntity[];
  vms: VMEntity[];
  vmMetrics: VMMetricEntity[];
  recommendations: OptimizationRecommendationEntity[];
  actions: OptimizationActionEntity[];
  costRecords: CostRecordEntity[];
  resourceSchedules: ResourceScheduleEntity[];
  activityLogs: ActivityLogEntity[];
  notifications: NotificationEntity[];
  reports: ReportEntity[];
  budgetThreshold: number;
  budgetConfig?: BudgetConfigEntity;
}

// In-memory cache synced with JSON file
let db: DatabaseSchema;

export function resetDatabase(): DatabaseSchema {
  if (fs.existsSync(DB_FILE)) {
    try {
      fs.unlinkSync(DB_FILE);
    } catch (e) {
      console.error('Error removing DB file for reset:', e);
    }
  }
  return loadDatabase();
}

export function loadDatabase(): DatabaseSchema {
  if (fs.existsSync(DB_FILE)) {
    try {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      db = JSON.parse(content);
      return db;
    } catch (e) {
      console.error('Error loading DB file, re-seeding:', e);
    }
  }

  // Initial Seed Data with bcrypt hashed passwords
  const salt = bcrypt.genSaltSync(10);
  const adminPass = bcrypt.hashSync('admin123', salt);
  const managerPass = bcrypt.hashSync('manager123', salt);
  const userPass = bcrypt.hashSync('user123', salt);

  const initialUsers: UserEntity[] = [
    {
      id: 'usr-admin-1',
      name: 'Sarah Jenkins',
      email: 'admin@cloudoptimize.com',
      password: adminPass,
      role: 'ADMIN',
      organization: 'CloudOptimize Enterprise',
      status: 'ACTIVE',
      lastLogin: new Date().toISOString(),
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      createdAt: new Date('2025-01-01').toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'usr-mgr-2',
      name: 'Alex Rivera',
      email: 'manager@cloudoptimize.com',
      password: managerPass,
      role: 'MANAGER',
      organization: 'CloudOptimize Enterprise',
      status: 'ACTIVE',
      lastLogin: new Date().toISOString(),
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      createdAt: new Date('2025-01-15').toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'usr-user-3',
      name: 'Rohan Sharma',
      email: 'user@cloudoptimize.com',
      password: userPass,
      role: 'USER',
      organization: 'CloudOptimize Enterprise',
      status: 'ACTIVE',
      lastLogin: new Date().toISOString(),
      createdAt: new Date('2025-02-01').toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'usr-viewer-4',
      name: 'Priya Patel',
      email: 'viewer@cloudoptimize.com',
      password: userPass,
      role: 'VIEWER',
      organization: 'CloudOptimize Enterprise',
      status: 'ACTIVE',
      lastLogin: new Date().toISOString(),
      createdAt: new Date('2025-02-10').toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const initialVMs: VMEntity[] = [
    {
      id: 'vm-prod-01',
      name: 'VM-Production-01',
      provider: 'AWS',
      region: 'ap-south-1 (Mumbai)',
      operatingSystem: 'Ubuntu 22.04 LTS',
      cpuCores: 8,
      ramGB: 32,
      storageGB: 500,
      cpuUsage: 84,
      ramUsage: 78,
      storageUsage: 65,
      hourlyCost: 12.50,
      monthlyCost: 9000,
      status: 'RUNNING',
      priority: 'CRITICAL',
      ipAddress: '13.233.104.52',
      uptime: '142 days 18 hrs',
      createdAt: '2025-11-12T10:00:00Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'vm-db-01',
      name: 'VM-Database-01',
      provider: 'GCP',
      region: 'asia-south1 (Delhi)',
      operatingSystem: 'RHEL 9',
      cpuCores: 16,
      ramGB: 64,
      storageGB: 1000,
      cpuUsage: 88,
      ramUsage: 92,
      storageUsage: 81,
      hourlyCost: 15.20,
      monthlyCost: 10944,
      status: 'WARNING',
      priority: 'CRITICAL',
      ipAddress: '34.126.88.102',
      uptime: '180 days 04 hrs',
      createdAt: '2025-10-04T08:30:00Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'vm-web-02',
      name: 'VM-Web-Server-02',
      provider: 'AWS',
      region: 'ap-south-1 (Mumbai)',
      operatingSystem: 'Ubuntu 22.04 LTS',
      cpuCores: 4,
      ramGB: 16,
      storageGB: 250,
      cpuUsage: 42,
      ramUsage: 51,
      storageUsage: 40,
      hourlyCost: 7.80,
      monthlyCost: 5616,
      status: 'RUNNING',
      priority: 'HIGH',
      ipAddress: '13.127.42.19',
      uptime: '72 days 11 hrs',
      createdAt: '2026-01-15T12:00:00Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'vm-dev-01',
      name: 'VM-Development-01',
      provider: 'Azure',
      region: 'centralindia (Pune)',
      operatingSystem: 'Ubuntu 22.04 LTS',
      cpuCores: 4,
      ramGB: 16,
      storageGB: 200,
      cpuUsage: 18,
      ramUsage: 31,
      storageUsage: 35,
      hourlyCost: 5.83,
      monthlyCost: 4200,
      status: 'RUNNING',
      priority: 'MEDIUM',
      ipAddress: '20.198.54.12',
      uptime: '55 days 09 hrs',
      createdAt: '2026-02-01T09:00:00Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'vm-test-04',
      name: 'VM-Test-04',
      provider: 'AWS',
      region: 'ap-south-1 (Mumbai)',
      operatingSystem: 'Ubuntu 22.04 LTS',
      cpuCores: 2,
      ramGB: 8,
      storageGB: 100,
      cpuUsage: 2,
      ramUsage: 8,
      storageUsage: 20,
      hourlyCost: 2.98,
      monthlyCost: 2150,
      status: 'STOPPED',
      priority: 'LOW',
      ipAddress: '13.232.11.89',
      uptime: '0 hrs (Stopped)',
      createdAt: '2026-02-18T14:15:00Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'vm-analytics-01',
      name: 'VM-Analytics-01',
      provider: 'GCP',
      region: 'asia-south1 (Delhi)',
      operatingSystem: 'Debian 12',
      cpuCores: 8,
      ramGB: 32,
      storageGB: 500,
      cpuUsage: 54,
      ramUsage: 62,
      storageUsage: 15,
      hourlyCost: 8.90,
      monthlyCost: 6408,
      status: 'RUNNING',
      priority: 'HIGH',
      ipAddress: '35.200.14.90',
      uptime: '77 days 02 hrs',
      createdAt: '2026-01-10T11:45:00Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'vm-web-03',
      name: 'VM-Web-03',
      provider: 'Azure',
      region: 'centralindia (Pune)',
      operatingSystem: 'Windows Server 2022',
      cpuCores: 4,
      ramGB: 16,
      storageGB: 300,
      cpuUsage: 94,
      ramUsage: 91,
      storageUsage: 88,
      hourlyCost: 9.40,
      monthlyCost: 6768,
      status: 'CRITICAL',
      priority: 'CRITICAL',
      ipAddress: '20.204.18.77',
      uptime: '27 days 14 hrs',
      createdAt: '2026-03-01T15:20:00Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'vm-auth-01',
      name: 'VM-Auth-Service-01',
      provider: 'AWS',
      region: 'ap-south-1 (Mumbai)',
      operatingSystem: 'Ubuntu 22.04 LTS',
      cpuCores: 2,
      ramGB: 8,
      storageGB: 120,
      cpuUsage: 32,
      ramUsage: 45,
      storageUsage: 30,
      hourlyCost: 4.10,
      monthlyCost: 2952,
      status: 'RUNNING',
      priority: 'HIGH',
      ipAddress: '15.207.88.31',
      uptime: '118 days 20 hrs',
      createdAt: '2025-12-01T16:00:00Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'vm-staging-02',
      name: 'VM-Staging-02',
      provider: 'DigitalOcean',
      region: 'BLR1 (Bangalore)',
      operatingSystem: 'Ubuntu 22.04 LTS',
      cpuCores: 2,
      ramGB: 4,
      storageGB: 80,
      cpuUsage: 12,
      ramUsage: 25,
      storageUsage: 22,
      hourlyCost: 2.10,
      monthlyCost: 1512,
      status: 'STOPPED',
      priority: 'LOW',
      ipAddress: '139.59.22.40',
      uptime: '0 hrs (Stopped)',
      createdAt: '2026-03-10T10:10:00Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'vm-ml-training',
      name: 'VM-ML-Inference-01',
      provider: 'GCP',
      region: 'asia-south1 (Delhi)',
      operatingSystem: 'Ubuntu 22.04 LTS',
      cpuCores: 16,
      ramGB: 64,
      storageGB: 800,
      cpuUsage: 68,
      ramUsage: 72,
      storageUsage: 55,
      hourlyCost: 18.50,
      monthlyCost: 13320,
      status: 'RUNNING',
      priority: 'HIGH',
      ipAddress: '34.93.112.5',
      uptime: '41 days 05 hrs',
      createdAt: '2026-02-15T18:00:00Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'vm-cache-01',
      name: 'VM-Redis-Cache-01',
      provider: 'AWS',
      region: 'ap-south-1 (Mumbai)',
      operatingSystem: 'Debian 12',
      cpuCores: 2,
      ramGB: 8,
      storageGB: 100,
      cpuUsage: 48,
      ramUsage: 82,
      storageUsage: 18,
      hourlyCost: 3.50,
      monthlyCost: 2520,
      status: 'RUNNING',
      priority: 'MEDIUM',
      ipAddress: '13.235.190.4',
      uptime: '67 days 08 hrs',
      createdAt: '2026-01-20T07:45:00Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'vm-sandbox-01',
      name: 'VM-Sandbox-QA-01',
      provider: 'DigitalOcean',
      region: 'BLR1 (Bangalore)',
      operatingSystem: 'Ubuntu 22.04 LTS',
      cpuCores: 1,
      ramGB: 2,
      storageGB: 50,
      cpuUsage: 0,
      ramUsage: 0,
      storageUsage: 10,
      hourlyCost: 1.20,
      monthlyCost: 864,
      status: 'STOPPED',
      priority: 'LOW',
      ipAddress: '139.59.90.11',
      uptime: '0 hrs (Stopped)',
      createdAt: '2026-03-20T11:00:00Z',
      updatedAt: new Date().toISOString(),
    },
  ];

  const initialRecommendations: OptimizationRecommendationEntity[] = [
    {
      id: 'opt-1',
      vmId: 'vm-dev-01',
      vmName: 'VM-Development-01',
      type: 'DOWNSIZE_VM',
      category: 'COST_SAVING',
      priority: 'HIGH',
      currentCostMonthly: 4200,
      recommendedCostMonthly: 2800,
      potentialSavingsMonthly: 1400,
      currentConfig: '4 vCPU / 16 GB RAM (Azure Pune)',
      recommendedConfig: '2 vCPU / 8 GB RAM (Azure Pune)',
      reason: 'CPU utilization has averaged 18% and RAM 31% over the last 30 days. Downsizing will preserve performance with ₹1,400/mo cost reduction.',
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'opt-2',
      vmId: 'vm-test-04',
      vmName: 'VM-Test-04',
      type: 'STOP_IDLE',
      category: 'IDLE_RESOURCES',
      priority: 'HIGH',
      currentCostMonthly: 2150,
      recommendedCostMonthly: 0,
      potentialSavingsMonthly: 2150,
      currentConfig: '2 vCPU / 8 GB RAM (AWS Mumbai)',
      recommendedConfig: 'Stopped / Auto-Scheduled',
      reason: 'VM has been completely idle with zero active workloads for over 8 days.',
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'opt-3',
      vmId: 'vm-analytics-01',
      vmName: 'VM-Analytics-01',
      type: 'OPTIMIZE_STORAGE',
      category: 'PERFORMANCE',
      priority: 'MEDIUM',
      currentCostMonthly: 6408,
      recommendedCostMonthly: 5538,
      potentialSavingsMonthly: 870,
      currentConfig: '500 GB SSD Persistent Disk (GCP Delhi)',
      recommendedConfig: '355 GB SSD Persistent Disk (GCP Delhi)',
      reason: '145 GB of unformatted block storage space has sat unattached for 45 days.',
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'opt-4',
      vmId: 'vm-prod-01',
      vmName: 'VM-Production-01',
      type: 'HIGH_COST',
      category: 'COST_SAVING',
      priority: 'HIGH',
      currentCostMonthly: 9000,
      recommendedCostMonthly: 4680,
      potentialSavingsMonthly: 4320,
      currentConfig: 'On-Demand c5.2xlarge (AWS Mumbai)',
      recommendedConfig: '1-Year Savings Plan Commitment',
      reason: 'Instance has run continuously for 140+ days. Converting from On-Demand to a 1-Year Reserved Plan cuts cost by 48%.',
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const initialMetrics: VMMetricEntity[] = [];
  initialVMs.forEach((vm) => {
    for (let i = 24; i >= 0; i--) {
      const time = new Date(Date.now() - i * 3600 * 1000).toISOString();
      initialMetrics.push({
        id: `metric-${vm.id}-${i}`,
        vmId: vm.id,
        cpuUsage: Math.max(2, Math.min(99, vm.cpuUsage + (Math.sin(i) * 10))),
        ramUsage: Math.max(5, Math.min(99, vm.ramUsage + (Math.cos(i) * 5))),
        storageUsage: vm.storageUsage,
        networkIn: Math.floor(100 + Math.random() * 400),
        networkOut: Math.floor(150 + Math.random() * 500),
        timestamp: time,
      });
    }
  });

  const initialActivities: ActivityLogEntity[] = [
    {
      id: 'act-1',
      vmName: 'VM-Production-01',
      action: 'VM Started',
      previousState: 'Stopped',
      newState: 'Running',
      user: 'Sarah Jenkins (Admin)',
      status: 'SUCCESS',
      details: 'Scheduled startup for business hours.',
      timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    },
    {
      id: 'act-2',
      vmName: 'VM-Database-01',
      action: 'Cost Alert',
      previousState: 'Normal',
      newState: 'Warning',
      user: 'System Monitor',
      status: 'WARNING',
      details: 'CPU utilization exceeded 85% for 4 consecutive hours.',
      timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'act-3',
      vmName: 'VM-Test-04',
      action: 'VM Stopped',
      previousState: 'Running',
      newState: 'Stopped',
      user: 'Alex Rivera (Manager)',
      status: 'SUCCESS',
      details: 'Manual stop initiated after QA run completion.',
      timestamp: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    },
    {
      id: 'act-4',
      vmName: 'VM-Analytics-01',
      action: 'Optimization Applied',
      previousState: '500 GB SSD',
      newState: '355 GB SSD',
      user: 'Sarah Jenkins (Admin)',
      status: 'SUCCESS',
      details: 'Purged 145 GB of unused unattached disk snapshots. Monthly savings: ₹870.',
      timestamp: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    },
  ];

  const initialNotifications: NotificationEntity[] = [
    {
      id: 'notif-1',
      title: 'Critical CPU Threshold Exceeded',
      message: 'VM-Web-03 CPU usage exceeded 94% threshold. Immediate scaling recommended.',
      type: 'VM_ALERT',
      read: false,
      link: '/vms/vm-web-03',
      createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    },
    {
      id: 'notif-2',
      title: 'Potential Savings Identified',
      message: 'Potential savings of ₹2,450/month identified on VM-Development-01 via downsizing.',
      type: 'OPTIMIZATION',
      read: false,
      link: '/optimization',
      createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    },
    {
      id: 'notif-3',
      title: 'Optimization Applied Successfully',
      message: 'Storage optimization applied to VM-Analytics-01. Reclaimed ₹870/month.',
      type: 'OPTIMIZATION',
      read: true,
      link: '/history',
      createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
    },
    {
      id: 'notif-4',
      title: 'Idle Instance Alert',
      message: 'VM-Test-04 has been idle for 8 days. Consider stopping or decommissioning.',
      type: 'VM_ALERT',
      read: true,
      link: '/optimization',
      createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    },
  ];

  const initialReports: ReportEntity[] = [
    {
      id: 'rep-1',
      title: 'Monthly Cloud Infrastructure Cost Report',
      type: 'MONTHLY_COST',
      summary: 'Total cloud compute expenditure for the current cycle reached ₹42,850 across 12 provisioned VMs. AWS represents 44% of total spend.',
      metricsJson: JSON.stringify({
        'Total Spend': '₹42,850',
        'AWS Spend': '₹18,852',
        'GCP Spend': '₹13,500',
        'Azure Spend': '₹10,498',
        'Top Cost Center': 'Production Cluster (₹19,944)',
      }),
      fileSize: '2.4 MB',
      generatedDate: '2026-09-01',
    },
    {
      id: 'rep-2',
      title: 'VM Utilization & Performance Audit',
      type: 'VM_UTILIZATION',
      summary: 'Average fleet CPU utilization stands at 48%, with 2 VMs experiencing memory pressure and 3 idle instances.',
      metricsJson: JSON.stringify({
        'Avg Fleet CPU': '48%',
        'Avg Fleet RAM': '56%',
        'Over-provisioned Count': '2 VMs',
        'Under-provisioned Count': '1 VM',
        'Peak Memory Usage': '92% (VM-Database-01)',
      }),
      fileSize: '1.8 MB',
      generatedDate: '2026-09-15',
    },
    {
      id: 'rep-3',
      title: 'Cloud Cost Optimization & Savings Plan',
      type: 'OPTIMIZATION',
      summary: 'Identified ₹8,740 in monthly recurring savings opportunities with an overall cluster efficiency score of 82%.',
      metricsJson: JSON.stringify({
        'Potential Monthly Savings': '₹8,740',
        'Potential Annualized Savings': '₹1,04,880',
        'Optimization Score': '82%',
        'Total Rightsizing Actions': '4 Pending',
      }),
      fileSize: '3.1 MB',
      generatedDate: '2026-09-25',
    },
  ];

  const initialSchedules: ResourceScheduleEntity[] = [
    {
      id: 'sched-dev-1',
      vmId: 'vm-dev-01',
      vmName: 'VM-Development-01',
      name: 'VM-Development-01 - Nightly Off-Hours',
      scheduleType: 'NIGHTLY_SHUTDOWN',
      stopTime: '19:00',
      startTime: '07:00',
      daysOfWeek: 'MON,TUE,WED,THU,FRI',
      timezone: 'Asia/Kolkata',
      status: 'ACTIVE',
      estimatedMonthlySavings: 2752,
      lastExecutedAt: new Date().toISOString(),
      nextRunAction: 'STOP',
      nextRunTime: new Date(Date.now() + 4 * 3600 * 1000).toISOString(),
      createdAt: new Date('2026-03-01').toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'sched-test-1',
      vmId: 'vm-test-04',
      vmName: 'VM-Test-04',
      name: 'VM-Test-04 - Weekend Pause',
      scheduleType: 'WEEKEND_OFF',
      stopTime: '18:00',
      startTime: '08:00',
      daysOfWeek: 'SAT,SUN',
      timezone: 'Asia/Kolkata',
      status: 'ACTIVE',
      estimatedMonthlySavings: 1840,
      lastExecutedAt: new Date().toISOString(),
      nextRunAction: 'STOP',
      nextRunTime: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      createdAt: new Date('2026-03-05').toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  db = {
    users: initialUsers,
    vms: initialVMs,
    vmMetrics: initialMetrics,
    recommendations: initialRecommendations,
    actions: [],
    costRecords: [],
    resourceSchedules: initialSchedules,
    activityLogs: initialActivities,
    notifications: initialNotifications,
    reports: initialReports,
    budgetThreshold: 50000,
    budgetConfig: {
      id: 'bg-config-1',
      name: 'Monthly Infrastructure Spending Limit',
      monthlyThreshold: 50000,
      warningThresholdPercent: 80,
      criticalThresholdPercent: 95,
      status: 'NORMAL',
      notifyEmail: true,
      lastCheckedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  };

  saveDatabase();
  return db;
}

export function saveDatabase(): void {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (e) {
    console.error('Error saving DB file:', e);
  }
}

// Database helper operations mirroring Prisma Client API
export const database = {
  get data() {
    if (!db) {
      loadDatabase();
    }
    return db;
  },
  save: saveDatabase,

  // Users
  users: {
    findMany: () => database.data.users,
    findById: (id: string) => database.data.users.find((u) => u.id === id),
    findByEmail: (email: string) => database.data.users.find((u) => u.email.toLowerCase() === email.toLowerCase()),
    create: (user: Omit<UserEntity, 'id' | 'createdAt' | 'updatedAt'>) => {
      const newUser: UserEntity = {
        ...user,
        id: `usr-${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      database.data.users.push(newUser);
      database.save();
      return newUser;
    },
    update: (id: string, updates: Partial<UserEntity>) => {
      const idx = database.data.users.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      database.data.users[idx] = {
        ...database.data.users[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      database.save();
      return database.data.users[idx];
    },
    delete: (id: string) => {
      const idx = database.data.users.findIndex((u) => u.id === id);
      if (idx === -1) return false;
      database.data.users.splice(idx, 1);
      database.save();
      return true;
    },
  },

  // VMs
  vms: {
    findMany: () => database.data.vms,
    findById: (id: string) => database.data.vms.find((v) => v.id === id),
    create: (vm: Omit<VMEntity, 'id' | 'createdAt' | 'updatedAt'>) => {
      const newVM: VMEntity = {
        ...vm,
        id: `vm-${Date.now().toString().slice(-6)}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      database.data.vms.push(newVM);
      database.save();
      return newVM;
    },
    update: (id: string, updates: Partial<VMEntity>) => {
      const idx = database.data.vms.findIndex((v) => v.id === id);
      if (idx === -1) return null;
      database.data.vms[idx] = {
        ...database.data.vms[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      database.save();
      return database.data.vms[idx];
    },
    delete: (id: string) => {
      const idx = database.data.vms.findIndex((v) => v.id === id);
      if (idx === -1) return false;
      database.data.vms.splice(idx, 1);
      // also cleanup recommendations & metrics
      database.data.recommendations = database.data.recommendations.filter((r) => r.vmId !== id);
      database.data.vmMetrics = database.data.vmMetrics.filter((m) => m.vmId !== id);
      database.save();
      return true;
    },
  },

  // Metrics
  metrics: {
    findByVmId: (vmId: string, limit = 24) => {
      return database.data.vmMetrics
        .filter((m) => m.vmId === vmId)
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
        .slice(-limit);
    },
    create: (metric: Omit<VMMetricEntity, 'id'>) => {
      const newMetric: VMMetricEntity = {
        ...metric,
        id: `metric-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      database.data.vmMetrics.push(newMetric);
      // keep only last 500 metrics to prevent runaway memory
      if (database.data.vmMetrics.length > 500) {
        database.data.vmMetrics.splice(0, database.data.vmMetrics.length - 500);
      }
      database.save();
      return newMetric;
    },
  },

  // Recommendations
  recommendations: {
    findMany: (status?: string) => {
      if (status) {
        return database.data.recommendations.filter((r) => r.status === status);
      }
      return database.data.recommendations;
    },
    findById: (id: string) => database.data.recommendations.find((r) => r.id === id),
    create: (rec: Omit<OptimizationRecommendationEntity, 'id' | 'createdAt' | 'updatedAt'>) => {
      const newRec: OptimizationRecommendationEntity = {
        ...rec,
        id: `opt-${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      database.data.recommendations.push(newRec);
      database.save();
      return newRec;
    },
    update: (id: string, updates: Partial<OptimizationRecommendationEntity>) => {
      const idx = database.data.recommendations.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      database.data.recommendations[idx] = {
        ...database.data.recommendations[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      database.save();
      return database.data.recommendations[idx];
    },
  },

  // Actions
  actions: {
    create: (action: Omit<OptimizationActionEntity, 'id' | 'executedAt'>) => {
      const newAction: OptimizationActionEntity = {
        ...action,
        id: `act-${Date.now()}`,
        executedAt: new Date().toISOString(),
      };
      database.data.actions.push(newAction);
      database.save();
      return newAction;
    },
  },

  // Activity Logs
  activityLogs: {
    findMany: () => [...database.data.activityLogs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    create: (log: Omit<ActivityLogEntity, 'id' | 'timestamp'>) => {
      const newLog: ActivityLogEntity = {
        ...log,
        id: `act-log-${Date.now()}`,
        timestamp: new Date().toISOString(),
      };
      database.data.activityLogs.unshift(newLog);
      database.save();
      return newLog;
    },
  },

  // Notifications
  notifications: {
    findMany: () => [...database.data.notifications].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    create: (notif: Omit<NotificationEntity, 'id' | 'createdAt'>) => {
      const newNotif: NotificationEntity = {
        ...notif,
        id: `notif-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      database.data.notifications.unshift(newNotif);
      database.save();
      return newNotif;
    },
    markRead: (id: string) => {
      const notif = database.data.notifications.find((n) => n.id === id);
      if (notif) {
        notif.read = true;
        database.save();
      }
      return notif;
    },
    markAllRead: () => {
      database.data.notifications.forEach((n) => (n.read = true));
      database.save();
      return true;
    },
    clearAll: () => {
      database.data.notifications = [];
      database.save();
      return true;
    },
  },

  // Reports
  reports: {
    findMany: () => database.data.reports,
    findById: (id: string) => database.data.reports.find((r) => r.id === id),
  },

  // Cost Records
  costRecords: {
    findMany: (filter?: { vmId?: string; status?: string }) => {
      let records = database.data.costRecords || [];
      if (filter?.vmId) {
        records = records.filter((c) => c.vmId === filter.vmId);
      }
      if (filter?.status) {
        records = records.filter((c) => c.status === filter.status);
      }
      return records;
    },
    findById: (id: string) => (database.data.costRecords || []).find((c) => c.id === id),
    create: (record: Omit<CostRecordEntity, 'id' | 'recordedAt'>) => {
      if (!database.data.costRecords) {
        database.data.costRecords = [];
      }
      const newRecord: CostRecordEntity = {
        ...record,
        id: `cost-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        activeHours: record.activeHours ?? 0,
        chargedAmount: record.chargedAmount ?? 0,
        status: record.status ?? 'PENDING',
        recordedAt: new Date().toISOString(),
      };
      database.data.costRecords.unshift(newRecord);
      database.save();
      return newRecord;
    },
    update: (id: string, updates: Partial<CostRecordEntity>) => {
      if (!database.data.costRecords) return null;
      const idx = database.data.costRecords.findIndex((c) => c.id === id);
      if (idx === -1) return null;
      database.data.costRecords[idx] = {
        ...database.data.costRecords[idx],
        ...updates,
      };
      database.save();
      return database.data.costRecords[idx];
    },
  },

  // Resource Schedules
  resourceSchedules: {
    findMany: (filter?: { vmId?: string; status?: string }) => {
      let items = database.data.resourceSchedules || [];
      if (filter?.vmId) {
        items = items.filter((s) => s.vmId === filter.vmId);
      }
      if (filter?.status) {
        items = items.filter((s) => s.status === filter.status);
      }
      return items;
    },
    findById: (id: string) => (database.data.resourceSchedules || []).find((s) => s.id === id),
    create: (sched: Omit<ResourceScheduleEntity, 'id' | 'createdAt' | 'updatedAt'>) => {
      if (!database.data.resourceSchedules) {
        database.data.resourceSchedules = [];
      }
      const now = new Date().toISOString();
      const newSchedule: ResourceScheduleEntity = {
        ...sched,
        id: `sched-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: now,
        updatedAt: now,
      };
      database.data.resourceSchedules.unshift(newSchedule);
      database.save();
      return newSchedule;
    },
    update: (id: string, updates: Partial<ResourceScheduleEntity>) => {
      if (!database.data.resourceSchedules) return null;
      const idx = database.data.resourceSchedules.findIndex((s) => s.id === id);
      if (idx === -1) return null;
      database.data.resourceSchedules[idx] = {
        ...database.data.resourceSchedules[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      database.save();
      return database.data.resourceSchedules[idx];
    },
    delete: (id: string) => {
      if (!database.data.resourceSchedules) return false;
      const initialLen = database.data.resourceSchedules.length;
      database.data.resourceSchedules = database.data.resourceSchedules.filter((s) => s.id !== id);
      database.save();
      return database.data.resourceSchedules.length < initialLen;
    },
  },

  // Settings & Budget Config
  budget: {
    get: () => database.data.budgetThreshold || 50000,
    set: (amount: number) => {
      database.data.budgetThreshold = amount;
      if (database.data.budgetConfig) {
        database.data.budgetConfig.monthlyThreshold = amount;
      }
      database.save();
      return amount;
    },
    getConfig: (): BudgetConfigEntity => {
      if (!database.data.budgetConfig) {
        database.data.budgetConfig = {
          id: 'bg-config-1',
          name: 'Monthly Infrastructure Spending Limit',
          monthlyThreshold: database.data.budgetThreshold || 50000,
          warningThresholdPercent: 80,
          criticalThresholdPercent: 95,
          status: 'NORMAL',
          notifyEmail: true,
          alertEmail: 'admin@cloudoptimize.internal',
          perVmThreshold: 10000,
          emailFrequency: 'IMMEDIATE',
          lastCheckedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          recentAlertLogs: [
            {
              id: 'alert-log-1',
              recipient: 'admin@cloudoptimize.internal',
              subject: '⚡ Threshold Approaching: Cloud Infrastructure at 80%',
              bodyPreview: 'Monthly cloud spending reached ₹40,000 (80.0% of limit). 12 active VMs monitored.',
              triggeredBy: 'WARNING_THRESHOLD',
              status: 'DELIVERED',
              timestamp: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
            },
          ],
        };
        database.save();
      } else {
        if (!database.data.budgetConfig.alertEmail) {
          database.data.budgetConfig.alertEmail = 'admin@cloudoptimize.internal';
        }
        if (!database.data.budgetConfig.perVmThreshold) {
          database.data.budgetConfig.perVmThreshold = 10000;
        }
        if (!database.data.budgetConfig.recentAlertLogs) {
          database.data.budgetConfig.recentAlertLogs = [];
        }
      }
      return database.data.budgetConfig;
    },
    updateConfig: (updates: Partial<BudgetConfigEntity>): BudgetConfigEntity => {
      const current = database.budget.getConfig();
      database.data.budgetConfig = {
        ...current,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      if (updates.monthlyThreshold !== undefined) {
        database.data.budgetThreshold = updates.monthlyThreshold;
      }
      database.save();
      return database.data.budgetConfig;
    },
  },
};

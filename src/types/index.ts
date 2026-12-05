export type UserRole = 'Admin' | 'Manager' | 'Viewer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organization: string;
  status: 'Active' | 'Deactivated';
  lastLogin: string;
  avatarUrl?: string;
}

export type VMStatus = 'Running' | 'Stopped' | 'Warning' | 'Critical';
export type VMPriority = 'Priority 1 – Critical' | 'Priority 2 – High' | 'Priority 3 – Medium' | 'Priority 4 – Low';
export type CloudProvider = 'AWS' | 'GCP' | 'Azure' | 'DigitalOcean';

export interface VM {
  id: string;
  name: string;
  provider: CloudProvider;
  region: string;
  cpuUsage: number; // percentage
  ramUsage: number; // percentage
  storageUsage: number; // percentage
  hourlyCost: number; // in ₹
  monthlyCost: number; // calculated in ₹
  status: VMStatus;
  priority: VMPriority;
  os: 'Ubuntu 22.04 LTS' | 'RHEL 9' | 'Windows Server 2022' | 'Debian 12';
  createdDate: string;
  uptime: string;
  ipAddress: string;
  vCpuCount: number;
  ramGb: number;
  diskGb: number;
  optimizationRecommended?: boolean;
  recommendationDetails?: {
    type: 'Downsize VM' | 'Stop Idle VM' | 'Optimize Storage' | 'Reserved Instance';
    description: string;
    recommendedCostMonthly: number;
    potentialSavingsMonthly: number;
    recommendedConfig: string;
    priority: 'High' | 'Medium' | 'Low';
  };
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  vmId?: string;
  vmName: string;
  action: 'VM Created' | 'VM Updated' | 'VM Started' | 'VM Stopped' | 'Optimization Applied' | 'Optimization Rejected' | 'Optimization Recommended' | 'Cost Alert Triggered' | 'VM Deleted';
  previousState?: string;
  newState?: string;
  user: string;
  status: 'Success' | 'Warning' | 'Failed' | 'Info';
  details?: string;
}

export interface NotificationItem {
  id: string;
  timestamp: string;
  title: string;
  message: string;
  type: 'warning' | 'savings' | 'success' | 'critical' | 'info';
  read: boolean;
  link?: string;
}

export interface OptimizationRecommendation {
  id: string;
  vmId: string;
  vmName: string;
  type: 'Downsize VM' | 'Stop Idle VM' | 'Optimize Storage' | 'Reserved Instance';
  category: 'Cost Saving' | 'Performance' | 'Idle Resources';
  priority: 'High' | 'Medium' | 'Low';
  metrics: {
    cpuPercent: number;
    ramPercent: number;
    idleDays?: number;
    unusedGb?: number;
  };
  currentCostMonthly: number;
  recommendedCostMonthly: number;
  potentialSavingsMonthly: number;
  currentConfig: string;
  recommendedConfig: string;
  reason: string;
}

export interface ReportItem {
  id: string;
  title: string;
  description: string;
  type: 'Monthly Cost' | 'VM Utilization' | 'Optimization' | 'Savings' | 'Infrastructure Health';
  generatedDate: string;
  fileSize: string;
  summary: string;
  metrics: Record<string, string | number>;
}

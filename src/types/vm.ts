export type CloudProvider = 'AWS' | 'GCP' | 'Azure' | 'On-Prem';

export type OptimizationStatus =
  | 'overprovisioned'
  | 'underprovisioned'
  | 'idle'
  | 'unattached_storage'
  | 'optimal';

export type RiskLevel = 'Low' | 'Medium' | 'High';

export interface VmTelemetry {
  timestamp: string;
  cpuPercent: number;
  memoryPercent: number;
  diskIops: number;
  networkMbps: number;
}

export interface RightsizingRecommendation {
  targetInstanceType: string;
  targetVCpu: number;
  targetRamGb: number;
  currentMonthlyCost: number;
  targetMonthlyCost: number;
  monthlySavings: number;
  savingsPercentage: number;
  reasoning: string;
  riskLevel: RiskLevel;
  conversionType: 'Downsize' | 'Upsize' | 'Family Upgrade (ARM/Graviton)' | 'Spot Convert' | 'Decommission';
  terraformCode: string;
  cliCommand: string;
}

export interface VmInstance {
  id: string;
  name: string;
  provider: CloudProvider;
  region: string;
  zone: string;
  instanceType: string;
  vCpu: number;
  ramGb: number;
  os: 'Linux (Ubuntu)' | 'Linux (RHEL)' | 'Windows Server' | 'Debian';
  workloadType: 'Web Frontend' | 'PostgreSQL DB' | 'Redis Cache' | 'K8s Worker Node' | 'AI Inference' | 'CI/CD Build Runner' | 'Dev Environment';
  status: OptimizationStatus;
  avgCpu30d: number;
  peakCpu30d: number;
  avgMem30d: number;
  monthlyCost: number;
  unattachedDiskGb?: number;
  unattachedDiskCost?: number;
  tags: {
    environment: 'Production' | 'Staging' | 'Development' | 'QA';
    owner: string;
    costCenter: string;
  };
  recommendation?: RightsizingRecommendation;
  telemetryHistory: VmTelemetry[];
  isApplied?: boolean;
}

export interface FleetSummary {
  totalVms: number;
  totalMonthlySpend: number;
  potentialMonthlySavings: number;
  savingsPercentage: number;
  overprovisionedCount: number;
  underprovisionedCount: number;
  idleCount: number;
  optimalCount: number;
  co2SavingsKg: number;
}

export interface CostSimulatorConfig {
  riCoveragePercent: number;
  spotRatioPercent: number;
  autoShutdownNonProd: boolean;
  purgeUnattachedDisks: boolean;
  gravitonMigrationPercent: number;
}

export interface AiAdvisorResponse {
  executiveSummary: string;
  keyRecommendations: string[];
  terraformSnippet: string;
  CLICommand: string;
  riskAssessment: { vmName: string; riskLevel: RiskLevel; mitigation: string }[];
  estimatedMonthlySavingsUsd: number;
}

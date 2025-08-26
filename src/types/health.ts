export interface PodHealth {
  podUrl: string;
  status: string;
  responseTimeMs: number;
}

export interface AppHealth {
  appCode: string;
  overallStatus: string;
  pods: PodHealth[];
  lastChecked: string;
}

export interface HealthSummary {
  totalApps: number;
  healthyApps: number;
  failedApps: number;
  apps: AppHealth[];
  lastUpdated: string;
}

export interface AppInfo {
  appCode: string;
  appName: string;
}

export interface AppHealthWithInfo extends AppHealth {
  appName?: string;
}

export interface AppCodeSummary {
  appCode: string;
  appName: string;
  totalInstances: number;
  healthyInstances: number;
  failedInstances: number;
  overallStatus: 'UP' | 'DOWN' | 'PARTIAL' | 'LOADING';
  instances: AppHealth[];
}
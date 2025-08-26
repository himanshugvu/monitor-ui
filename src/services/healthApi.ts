import axios from 'axios';
import { HealthSummary, AppHealth, AppInfo } from '../types/health';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8090/apps';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

export const healthApi = {
  getAllAppInfos: async (): Promise<AppInfo[]> => {
    const response = await api.get<AppInfo[]>('/info');
    return response.data;
  },

  getHealthSummary: async (): Promise<HealthSummary> => {
    const response = await api.get<HealthSummary>('/health-summary');
    return response.data;
  },

  getAppHealth: async (appCode: string): Promise<AppHealth> => {
    const response = await api.get<AppHealth>(`/${appCode}/health`);
    return response.data;
  },

  refreshCache: async (): Promise<void> => {
    await api.post('/cache/refresh');
  },

  getCacheStatus: async (): Promise<any> => {
    const response = await api.get('/cache/status');
    return response.data;
  },
};
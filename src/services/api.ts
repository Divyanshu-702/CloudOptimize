import axios from 'axios';

// Strictly in-memory token store (never persisted to localStorage or sessionStorage)
let inMemoryAccessToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function clearAccessToken(): void {
  inMemoryAccessToken = null;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedCallback = handler;
}

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

// Request interceptor to attach in-memory Bearer token when available
api.interceptors.request.use(
  (config) => {
    if (inMemoryAccessToken) {
      config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle expired or unauthorized sessions
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = String(error.config?.url || '');
    const isAuthProbe = requestUrl.includes('/auth/me') || requestUrl.includes('/auth/login');
    if (error.response?.status === 401 && !isAuthProbe) {
      clearAccessToken();
      if (onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
    }
    return Promise.reject(error);
  }
);

// Modular API Client Services
export const authService = {
  login: (credentials: { email: string; password: string; rememberMe?: boolean }) =>
    api.post('/auth/login', credentials),
  register: (userData: any) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  getMe: () => api.get('/auth/me'),
};

export const vmService = {
  getAll: (params?: { search?: string; status?: string; provider?: string; priority?: string }) =>
    api.get('/vms', { params }),
  getById: (id: string) => api.get(`/vms/${id}`),
  create: (vmData: any) => api.post('/vms', vmData),
  update: (id: string, vmData: any) => api.put(`/vms/${id}`, vmData),
  delete: (id: string) => api.delete(`/vms/${id}`),
  start: (id: string) => api.patch(`/vms/${id}/start`),
  stop: (id: string) => api.patch(`/vms/${id}/stop`),
};

export const optimizationService = {
  getAll: (params?: { category?: string; priority?: string; status?: string }) =>
    api.get('/optimization', { params }),
  apply: (id: string) => api.post(`/optimization/${id}/apply`),
  ignore: (id: string) => api.post(`/optimization/${id}/ignore`),
};

export const analyticsService = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getCost: () => api.get('/analytics/cost'),
  getUtilization: (range: string = '24h') => api.get('/analytics/utilization', { params: { range } }),
};

export const historyService = {
  getAll: (params?: { search?: string; action?: string }) => api.get('/history', { params }),
};

export const reportService = {
  getAll: () => api.get('/reports'),
  getById: (id: string) => api.get(`/reports/${id}`),
  getExportData: () => api.get('/reports/export-data'),
  download: (id: string) => api.get(`/reports/${id}/download`, { responseType: 'blob' }),
};

export const notificationService = {
  getAll: () => api.get('/notifications'),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
  clearAll: () => api.delete('/notifications/clear'),
};

export const userService = {
  getAll: () => api.get('/users'),
  create: (userData: any) => api.post('/users', userData),
  updateRole: (id: string, role: string) => api.patch(`/users/${id}/role`, { role }),
  toggleStatus: (id: string) => api.patch(`/users/${id}/status`),
  delete: (id: string) => api.delete(`/users/${id}`),
  updateProfile: (profileData: any) => api.patch('/users/profile', profileData),
};

export const settingsService = {
  getBudget: () => api.get('/settings/budget'),
  setBudget: (threshold: number) => api.post('/settings/budget', { threshold }),
  updateBudgetConfig: (configData: {
    monthlyThreshold?: number;
    warningThresholdPercent?: number;
    criticalThresholdPercent?: number;
    notifyEmail?: boolean;
    alertEmail?: string;
    perVmThreshold?: number;
    emailFrequency?: 'IMMEDIATE' | 'DAILY_DIGEST';
  }) => api.post('/settings/budget', configData),
  checkBudgetAlerts: () => api.post('/settings/budget/check'),
  sendTestEmail: (email?: string) => api.post('/settings/budget/test-email', { email }),
};

export const billingClientService = {
  getSummary: () => api.get('/billing/summary'),
  getPending: (vmId?: string) => api.get('/billing/pending', { params: { vmId } }),
  processCharges: () => api.post('/billing/process'),
  finalizeCharge: (id: string, status: 'BILLED' | 'PAID' = 'BILLED') => api.patch(`/billing/finalize/${id}`, { status }),
};

export const schedulerClientService = {
  getSchedules: () => api.get('/schedules'),
  createSchedule: (scheduleData: any) => api.post('/schedules', scheduleData),
  updateSchedule: (id: string, updates: any) => api.put(`/schedules/${id}`, updates),
  deleteSchedule: (id: string) => api.delete(`/schedules/${id}`),
  evaluateSchedules: () => api.post('/schedules/evaluate'),
};

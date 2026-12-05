import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';

// Controllers
import * as authCtrl from '../controllers/authController';
import * as vmCtrl from '../controllers/vmController';
import * as optCtrl from '../controllers/optimizationController';
import * as analyticsCtrl from '../controllers/analyticsController';
import * as historyCtrl from '../controllers/historyController';
import * as reportCtrl from '../controllers/reportController';
import * as notifCtrl from '../controllers/notificationController';
import * as userCtrl from '../controllers/userController';
import * as billingCtrl from '../controllers/billingController';
import * as schedCtrl from '../controllers/schedulerController';

export const apiRouter = Router();

// ==========================================
// 1. Authentication Routes (Public)
// ==========================================
apiRouter.post('/auth/register', authCtrl.register);
apiRouter.post('/auth/login', authCtrl.login);
apiRouter.post('/auth/logout', authCtrl.logout);
apiRouter.post('/auth/forgot-password', authCtrl.forgotPassword);
apiRouter.get('/auth/me', authenticate, authCtrl.getMe);

// ==========================================
// 2. Virtual Machine Management Routes
// ==========================================
apiRouter.get('/vms', authenticate, vmCtrl.getVMs);
apiRouter.get('/vms/:id', authenticate, vmCtrl.getVMById);
apiRouter.post('/vms', authenticate, requireRole(['ADMIN', 'MANAGER']), vmCtrl.createVM);
apiRouter.put('/vms/:id', authenticate, requireRole(['ADMIN', 'MANAGER']), vmCtrl.updateVM);
apiRouter.delete('/vms/:id', authenticate, requireRole(['ADMIN']), vmCtrl.deleteVM);
apiRouter.patch('/vms/:id/start', authenticate, requireRole(['ADMIN', 'MANAGER']), vmCtrl.startVM);
apiRouter.patch('/vms/:id/stop', authenticate, requireRole(['ADMIN', 'MANAGER']), vmCtrl.stopVM);

// ==========================================
// 3. Optimization Engine Routes
// ==========================================
apiRouter.get('/optimization', authenticate, optCtrl.getRecommendations);
apiRouter.post('/optimization/:id/apply', authenticate, requireRole(['ADMIN', 'MANAGER']), optCtrl.applyRecommendation);
apiRouter.post('/optimization/:id/ignore', authenticate, requireRole(['ADMIN', 'MANAGER']), optCtrl.ignoreRecommendation);

// ==========================================
// 4. Analytics & Dashboard Routes
// ==========================================
apiRouter.get('/analytics/dashboard', authenticate, analyticsCtrl.getDashboardAnalytics);
apiRouter.get('/analytics/cost', authenticate, analyticsCtrl.getCostAnalytics);
apiRouter.get('/analytics/utilization', authenticate, analyticsCtrl.getUtilizationAnalytics);

// ==========================================
// 5. Activity History Audit Routes
// ==========================================
apiRouter.get('/history', authenticate, historyCtrl.getHistory);

// ==========================================
// 6. Reports Routes
// ==========================================
apiRouter.get('/reports', authenticate, reportCtrl.getReports);
apiRouter.get('/reports/export-data', authenticate, reportCtrl.getMonthlyExportData);
apiRouter.get('/reports/:id', authenticate, reportCtrl.getReportById);
apiRouter.get('/reports/:id/download', authenticate, reportCtrl.downloadReport);

// ==========================================
// 7. Notification Routes
// ==========================================
apiRouter.get('/notifications', authenticate, notifCtrl.getNotifications);
apiRouter.patch('/notifications/:id/read', authenticate, notifCtrl.markAsRead);
apiRouter.post('/notifications/read-all', authenticate, notifCtrl.markAllRead);
apiRouter.delete('/notifications/clear', authenticate, notifCtrl.clearAll);

// ==========================================
// 8. User Management & Admin Routes
// ==========================================
apiRouter.get('/users', authenticate, requireRole(['ADMIN']), userCtrl.getUsers);
apiRouter.post('/users', authenticate, requireRole(['ADMIN']), userCtrl.createUser);
apiRouter.patch('/users/:id/role', authenticate, requireRole(['ADMIN']), userCtrl.updateUserRole);
apiRouter.patch('/users/:id/status', authenticate, requireRole(['ADMIN']), userCtrl.toggleUserStatus);
apiRouter.delete('/users/:id', authenticate, requireRole(['ADMIN']), userCtrl.deleteUser);
apiRouter.patch('/users/profile', authenticate, userCtrl.updateProfile);

// ==========================================
// 9. Settings & Budget Routes
// ==========================================
apiRouter.get('/settings/budget', authenticate, userCtrl.getBudget);
apiRouter.post('/settings/budget', authenticate, requireRole(['ADMIN', 'MANAGER']), userCtrl.setBudget);
apiRouter.post('/settings/budget/check', authenticate, requireRole(['ADMIN', 'MANAGER']), userCtrl.checkBudgetAlerts);
apiRouter.post('/settings/budget/test-email', authenticate, requireRole(['ADMIN', 'MANAGER']), userCtrl.sendTestEmailAlert);

// ==========================================
// 10. VM Usage & Billing Routes
// ==========================================
apiRouter.get('/billing/summary', authenticate, billingCtrl.getBillingSummary);
apiRouter.get('/billing/pending', authenticate, billingCtrl.getPendingCharges);
apiRouter.post('/billing/process', authenticate, requireRole(['ADMIN', 'MANAGER']), billingCtrl.processUsageCharges);
apiRouter.patch('/billing/finalize/:id', authenticate, requireRole(['ADMIN', 'MANAGER']), billingCtrl.finalizeCharge);

// ==========================================
// 11. Resource Scheduler Routes
// ==========================================
apiRouter.get('/schedules', authenticate, schedCtrl.getSchedules);
apiRouter.post('/schedules', authenticate, requireRole(['ADMIN', 'MANAGER']), schedCtrl.createSchedule);
apiRouter.put('/schedules/:id', authenticate, requireRole(['ADMIN', 'MANAGER']), schedCtrl.updateSchedule);
apiRouter.delete('/schedules/:id', authenticate, requireRole(['ADMIN', 'MANAGER']), schedCtrl.deleteSchedule);
apiRouter.post('/schedules/evaluate', authenticate, requireRole(['ADMIN', 'MANAGER']), schedCtrl.evaluateSchedules);


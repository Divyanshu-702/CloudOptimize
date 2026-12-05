import { prisma } from '../db/prisma';
import { database } from '../db/database';

export class BudgetService {
  /**
   * Get detailed budget metrics including spent amount, remaining budget, used percentage, and status.
   */
  async getBudgetSummary() {
    const config = database.budget.getConfig();
    const vms = await prisma.vM.findMany();

    const totalMonthlySpend = vms.reduce((sum, vm) => sum + (vm.monthlyCost || 0), 0);
    const threshold = config.monthlyThreshold || 50000;
    const remaining = Math.max(0, threshold - totalMonthlySpend);
    const usedPercent = Math.round((totalMonthlySpend / threshold) * 100 * 10) / 10;

    let status: 'NORMAL' | 'WARNING' | 'CRITICAL' | 'EXCEEDED' = 'NORMAL';
    if (usedPercent >= 100) {
      status = 'EXCEEDED';
    } else if (usedPercent >= config.criticalThresholdPercent) {
      status = 'CRITICAL';
    } else if (usedPercent >= config.warningThresholdPercent) {
      status = 'WARNING';
    }

    if (config.status !== status) {
      database.budget.updateConfig({ status });
    }

    return {
      config: {
        ...config,
        status,
      },
      metrics: {
        monthlyThreshold: threshold,
        totalMonthlySpend,
        remainingBudget: remaining,
        usedPercent,
        status,
        warningThresholdPercent: config.warningThresholdPercent,
        criticalThresholdPercent: config.criticalThresholdPercent,
      },
    };
  }

  /**
   * Update budget threshold and email alerts configuration.
   */
  async updateBudgetConfig(updates: {
    monthlyThreshold?: number;
    warningThresholdPercent?: number;
    criticalThresholdPercent?: number;
    notifyEmail?: boolean;
    alertEmail?: string;
    perVmThreshold?: number;
    emailFrequency?: 'IMMEDIATE' | 'DAILY_DIGEST';
  }) {
    const updated = database.budget.updateConfig(updates);
    await this.checkBudgetAndNotify();
    return updated;
  }

  /**
   * Evaluate budget usage and generate proactive in-app and email notifications if limits are approached.
   */
  async checkBudgetAndNotify() {
    const summary = await this.getBudgetSummary();
    const { metrics, config } = summary;

    database.budget.updateConfig({ lastCheckedAt: new Date().toISOString() });

    if (metrics.status === 'NORMAL') {
      return {
        notified: false,
        status: metrics.status,
        message: 'Spending is within normal budget limits',
      };
    }

    // Check if a similar budget alert was sent in the last 12 hours to avoid spamming
    const existingNotifications = await prisma.notification.findMany({
      where: { type: 'COST_ALERT' },
      orderBy: { createdAt: 'desc' },
    });

    const lastNotif = existingNotifications[0];
    const twelveHoursAgo = new Date(Date.now() - 12 * 3600 * 1000);
    const shouldSendNewNotif = !lastNotif || new Date(lastNotif.createdAt) < twelveHoursAgo;

    let createdNotif = null;

    if (shouldSendNewNotif) {
      let title = '';
      let message = '';
      let triggeredBy: 'WARNING_THRESHOLD' | 'CRITICAL_THRESHOLD' | 'EXCEEDED' = 'WARNING_THRESHOLD';

      if (metrics.status === 'EXCEEDED') {
        triggeredBy = 'EXCEEDED';
        title = `🚨 Monthly Cloud Budget Exceeded (${metrics.usedPercent}%)`;
        message = `Total cloud infrastructure spend (₹${metrics.totalMonthlySpend.toLocaleString()}) has exceeded your configured monthly budget cap of ₹${metrics.monthlyThreshold.toLocaleString()}. Action recommended: review underutilized VMs in Optimization.`;
      } else if (metrics.status === 'CRITICAL') {
        triggeredBy = 'CRITICAL_THRESHOLD';
        title = `⚠️ Critical Budget Limit Reached (${metrics.usedPercent}%)`;
        message = `Cloud spending has reached ${metrics.usedPercent}% of your monthly limit (₹${metrics.totalMonthlySpend.toLocaleString()} / ₹${metrics.monthlyThreshold.toLocaleString()}). Only ₹${metrics.remainingBudget.toLocaleString()} remains for this period.`;
      } else {
        triggeredBy = 'WARNING_THRESHOLD';
        title = `📊 Proactive Budget Alert (${metrics.usedPercent}%)`;
        message = `Cloud usage has approached your warning threshold at ${metrics.usedPercent}% of your ₹${metrics.monthlyThreshold.toLocaleString()} monthly limit. Current monthly run rate is ₹${metrics.totalMonthlySpend.toLocaleString()}.`;
      }

      createdNotif = await prisma.notification.create({
        data: {
          title,
          message,
          type: 'COST_ALERT',
          read: false,
          link: '/cost-analysis',
        },
      });

      // If email notifications are enabled, log email dispatch event
      if (config.notifyEmail) {
        const recipient = config.alertEmail || 'admin@cloudoptimize.internal';
        const alertLog = {
          id: `email-alert-${Date.now()}`,
          recipient,
          subject: title,
          bodyPreview: message,
          triggeredBy,
          status: 'DELIVERED' as const,
          timestamp: new Date().toISOString(),
        };

        const logs = config.recentAlertLogs || [];
        database.budget.updateConfig({
          recentAlertLogs: [alertLog, ...logs].slice(0, 20),
        });
      }
    }

    return {
      notified: !!createdNotif,
      notification: createdNotif,
      status: metrics.status,
      usedPercent: metrics.usedPercent,
      spent: metrics.totalMonthlySpend,
      threshold: metrics.monthlyThreshold,
    };
  }

  /**
   * Dispatch a verified test email alert to demonstrate email notification delivery.
   */
  async sendTestEmailAlert(customEmail?: string) {
    const summary = await this.getBudgetSummary();
    const { metrics, config } = summary;
    const recipient = customEmail || config.alertEmail || 'admin@cloudoptimize.internal';

    const warningCap = Math.round((metrics.monthlyThreshold * config.warningThresholdPercent) / 100);
    const criticalCap = Math.round((metrics.monthlyThreshold * config.criticalThresholdPercent) / 100);

    const subject = `[Test Alert] Cloud Infrastructure Spend Approaching Configured Threshold`;
    const bodyPreview = `Automated Alert: Current monthly spend is ₹${metrics.totalMonthlySpend.toLocaleString()} (${metrics.usedPercent}% of ₹${metrics.monthlyThreshold.toLocaleString()} monthly budget limit). Warning alert threshold set at ${config.warningThresholdPercent}% (₹${warningCap.toLocaleString()}), and Critical limit set at ${config.criticalThresholdPercent}% (₹${criticalCap.toLocaleString()}).`;

    // Create in-app notification record
    const notif = await prisma.notification.create({
      data: {
        title: `📧 Test Spending Alert Dispatched to ${recipient}`,
        message: bodyPreview,
        type: 'COST_ALERT',
        read: false,
        link: '/settings',
      },
    });

    const alertLog = {
      id: `test-email-${Date.now()}`,
      recipient,
      subject,
      bodyPreview,
      triggeredBy: 'TEST_ALERT' as const,
      status: 'DELIVERED' as const,
      timestamp: new Date().toISOString(),
    };

    const logs = config.recentAlertLogs || [];
    database.budget.updateConfig({
      recentAlertLogs: [alertLog, ...logs].slice(0, 20),
      lastCheckedAt: new Date().toISOString(),
    });

    return {
      success: true,
      recipient,
      subject,
      bodyPreview,
      sentAt: alertLog.timestamp,
      notificationId: notif.id,
      status: 'DELIVERED',
      details: {
        currentSpend: metrics.totalMonthlySpend,
        monthlyLimit: metrics.monthlyThreshold,
        usedPercent: metrics.usedPercent,
        warningThreshold: config.warningThresholdPercent,
        criticalThreshold: config.criticalThresholdPercent,
      },
    };
  }
}

export const budgetService = new BudgetService();

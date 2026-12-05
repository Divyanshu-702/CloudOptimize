import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { database } from '../db/database';
import { AuthRequest } from '../middleware/auth';

export const getUsers = async (req: AuthRequest, res: Response) => {
  try {
    const users = database.users.findMany();
    const safeUsers = users.map(({ password, ...u }) => u);
    return res.json({ success: true, data: safeUsers });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch users', errors: [err.message] });
  }
};

export const createUser = async (req: AuthRequest, res: Response) => {
  try {
    const { name, email, role, organization, password } = req.body;

    if (!name || !email) {
      return res.status(400).json({ success: false, message: 'Name and email are required' });
    }

    const existing = database.users.findByEmail(email);
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already exists' });
    }

    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(password || 'cloudoptimize123', salt);

    const newUser = database.users.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      role: role && ['ADMIN', 'MANAGER', 'USER', 'VIEWER'].includes(role) ? role : 'USER',
      organization: organization || 'CloudOptimize Enterprise',
      status: 'ACTIVE',
      lastLogin: 'Never',
    });

    const { password: _, ...safeUser } = newUser;
    return res.status(201).json({ success: true, message: 'User invited successfully', data: safeUser });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to create user', errors: [err.message] });
  }
};

export const updateUserRole = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!role || !['ADMIN', 'MANAGER', 'USER', 'VIEWER'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role specified' });
    }

    // Safety check: Don't allow changing role if it's the only ADMIN left
    const userToEdit = database.users.findById(id);
    if (!userToEdit) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (userToEdit.role === 'ADMIN' && role !== 'ADMIN') {
      const adminCount = database.users.findMany().filter((u) => u.role === 'ADMIN').length;
      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Cannot demote the final Administrator in the organization',
        });
      }
    }

    const updated = database.users.update(id, { role });
    const { password: _, ...safeUser } = updated!;
    return res.json({ success: true, message: `Role updated to ${role}`, data: safeUser });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to update role', errors: [err.message] });
  }
};

export const toggleUserStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const target = database.users.findById(id);

    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (target.role === 'ADMIN' && target.status === 'ACTIVE') {
      const activeAdmins = database.users.findMany().filter((u) => u.role === 'ADMIN' && u.status === 'ACTIVE').length;
      if (activeAdmins <= 1) {
        return res.status(400).json({ success: false, message: 'Cannot deactivate the sole active Administrator' });
      }
    }

    const newStatus = target.status === 'ACTIVE' ? 'DEACTIVATED' : 'ACTIVE';
    const updated = database.users.update(id, { status: newStatus });
    const { password: _, ...safeUser } = updated!;

    return res.json({
      success: true,
      message: `User ${target.name} is now ${newStatus.toLowerCase()}`,
      data: safeUser,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to toggle status', errors: [err.message] });
  }
};

export const deleteUser = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const target = database.users.findById(id);

    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (target.role === 'ADMIN') {
      const adminCount = database.users.findMany().filter((u) => u.role === 'ADMIN').length;
      if (adminCount <= 1) {
        return res.status(400).json({ success: false, message: 'Cannot delete the only Administrator' });
      }
    }

    database.users.delete(id);
    return res.json({ success: true, message: `User ${target.name} deleted successfully` });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to delete user', errors: [err.message] });
  }
};

export const updateProfile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { name, email, organization, newPassword } = req.body;
    const updates: any = {};

    if (name) updates.name = name.trim();
    if (email) updates.email = email.trim().toLowerCase();
    if (organization) updates.organization = organization.trim();
    if (newPassword && newPassword.length >= 6) {
      const salt = bcrypt.genSaltSync(10);
      updates.password = bcrypt.hashSync(newPassword, salt);
    }

    const updated = database.users.update(req.user.id, updates);
    const { password: _, ...safeUser } = updated!;
    return res.json({ success: true, message: 'Profile updated successfully', data: safeUser });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to update profile', errors: [err.message] });
  }
};

import { budgetService } from '../services/budgetService';

export const getBudget = async (req: AuthRequest, res: Response) => {
  try {
    const summary = await budgetService.getBudgetSummary();
    return res.json({ success: true, data: summary });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch budget configuration', errors: [err.message] });
  }
};

export const setBudget = async (req: AuthRequest, res: Response) => {
  try {
    const {
      threshold,
      monthlyThreshold,
      warningThresholdPercent,
      criticalThresholdPercent,
      notifyEmail,
      alertEmail,
      perVmThreshold,
      emailFrequency,
    } = req.body;
    const targetThreshold = threshold || monthlyThreshold;

    if (targetThreshold !== undefined && Number(targetThreshold) <= 0) {
      return res.status(400).json({ success: false, message: 'Budget threshold must be positive' });
    }

    const updatedConfig = await budgetService.updateBudgetConfig({
      monthlyThreshold: targetThreshold ? Number(targetThreshold) : undefined,
      warningThresholdPercent: warningThresholdPercent ? Number(warningThresholdPercent) : undefined,
      criticalThresholdPercent: criticalThresholdPercent ? Number(criticalThresholdPercent) : undefined,
      notifyEmail: notifyEmail !== undefined ? Boolean(notifyEmail) : undefined,
      alertEmail: alertEmail !== undefined ? String(alertEmail) : undefined,
      perVmThreshold: perVmThreshold !== undefined ? Number(perVmThreshold) : undefined,
      emailFrequency: emailFrequency !== undefined ? emailFrequency : undefined,
    });

    const summary = await budgetService.getBudgetSummary();
    return res.json({
      success: true,
      message: 'Budget threshold and alert settings updated successfully',
      data: summary,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to update budget settings', errors: [err.message] });
  }
};

export const checkBudgetAlerts = async (req: AuthRequest, res: Response) => {
  try {
    const result = await budgetService.checkBudgetAndNotify();
    return res.json({ success: true, message: 'Budget alert check evaluated', data: result });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to evaluate budget alerts', errors: [err.message] });
  }
};

export const sendTestEmailAlert = async (req: AuthRequest, res: Response) => {
  try {
    const { email } = req.body;
    const result = await budgetService.sendTestEmailAlert(email);
    return res.json({
      success: true,
      message: `Test spending limit alert email dispatched successfully to ${result.recipient}`,
      data: result,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to dispatch test email alert', errors: [err.message] });
  }
};

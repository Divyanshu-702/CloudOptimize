import { Response } from 'express';
import { database } from '../db/database';
import { AuthRequest } from '../middleware/auth';

export const getNotifications = async (req: AuthRequest, res: Response) => {
  try {
    const notifs = database.notifications.findMany();
    return res.json({
      success: true,
      data: notifs,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch notifications', errors: [err.message] });
  }
};

export const markAsRead = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const notif = database.notifications.markRead(id);
    if (!notif) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    return res.json({ success: true, data: notif });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to mark notification read', errors: [err.message] });
  }
};

export const markAllRead = async (req: AuthRequest, res: Response) => {
  try {
    database.notifications.markAllRead();
    return res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to mark notifications', errors: [err.message] });
  }
};

export const clearAll = async (req: AuthRequest, res: Response) => {
  try {
    database.notifications.clearAll();
    return res.json({ success: true, message: 'Notifications cleared' });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to clear notifications', errors: [err.message] });
  }
};

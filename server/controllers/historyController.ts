import { Response } from 'express';
import { database } from '../db/database';
import { AuthRequest } from '../middleware/auth';

export const getHistory = async (req: AuthRequest, res: Response) => {
  try {
    const { search, action } = req.query;
    let logs = database.activityLogs.findMany();

    if (search && typeof search === 'string') {
      const q = search.toLowerCase();
      logs = logs.filter(
        (l) =>
          l.vmName.toLowerCase().includes(q) ||
          l.user.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          (l.details && l.details.toLowerCase().includes(q))
      );
    }

    if (action && typeof action === 'string' && action !== 'ALL') {
      logs = logs.filter((l) => l.action.toLowerCase() === action.toLowerCase());
    }

    return res.json({
      success: true,
      data: logs,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch activity history', errors: [err.message] });
  }
};

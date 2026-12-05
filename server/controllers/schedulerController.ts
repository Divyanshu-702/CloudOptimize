import { Request, Response } from 'express';
import { schedulerService } from '../services/schedulerService';

/**
 * GET /api/schedules
 * List resource schedules & aggregate summary stats.
 */
export async function getSchedules(req: Request, res: Response) {
  try {
    const summary = await schedulerService.getSchedulerSummary();
    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch resource schedules',
      error: error.message,
    });
  }
}

/**
 * POST /api/schedules
 * Create a new automated shutdown/startup schedule.
 */
export async function createSchedule(req: Request, res: Response) {
  try {
    const { vmId, name, scheduleType, stopTime, startTime, daysOfWeek, timezone } = req.body;
    if (!vmId) {
      return res.status(400).json({
        success: false,
        message: 'vmId is required to create a schedule',
      });
    }

    const schedule = await schedulerService.createSchedule({
      vmId,
      name,
      scheduleType,
      stopTime,
      startTime,
      daysOfWeek,
      timezone,
    });

    return res.status(201).json({
      success: true,
      message: 'Resource schedule created successfully',
      data: schedule,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to create schedule',
      error: error.message,
    });
  }
}

/**
 * PUT /api/schedules/:id
 * Update an existing schedule or toggle status (ACTIVE/PAUSED).
 */
export async function updateSchedule(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const updated = await schedulerService.updateSchedule(id, req.body);
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Schedule not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Schedule updated successfully',
      data: updated,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update schedule',
      error: error.message,
    });
  }
}

/**
 * DELETE /api/schedules/:id
 * Delete a schedule.
 */
export async function deleteSchedule(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const deleted = await schedulerService.deleteSchedule(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Schedule not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Schedule deleted successfully',
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete schedule',
      error: error.message,
    });
  }
}

/**
 * POST /api/schedules/evaluate
 * Trigger immediate evaluation & execution of active schedules.
 */
export async function evaluateSchedules(req: Request, res: Response) {
  try {
    const result = await schedulerService.evaluateAndExecuteSchedules();
    return res.status(200).json({
      success: true,
      message: 'Schedules evaluated and executed',
      data: result,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to evaluate schedules',
      error: error.message,
    });
  }
}

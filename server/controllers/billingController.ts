import { Request, Response } from 'express';
import { billingService } from '../services/billingService';

/**
 * GET /api/billing/summary
 * Returns active usage hours, pending charges, and breakdown per VM.
 */
export async function getBillingSummary(req: Request, res: Response) {
  try {
    const summary = await billingService.getBillingSummary();
    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to generate billing summary',
      error: error.message,
    });
  }
}

/**
 * GET /api/billing/pending
 * Returns all pending cost records in the CostRecord model.
 */
export async function getPendingCharges(req: Request, res: Response) {
  try {
    const vmId = req.query.vmId as string | undefined;
    const records = await billingService.getPendingCharges(vmId);
    return res.status(200).json({
      success: true,
      count: records.length,
      data: records,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve pending charges',
      error: error.message,
    });
  }
}

/**
 * POST /api/billing/process
 * Synchronizes active VM usage hours and updates pending charges in CostRecord model.
 */
export async function processUsageCharges(req: Request, res: Response) {
  try {
    const updatedRecords = await billingService.processActiveVmUsageCharges();
    return res.status(200).json({
      success: true,
      message: 'Active VM usage charges processed successfully',
      count: updatedRecords.length,
      data: updatedRecords,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to process VM usage charges',
      error: error.message,
    });
  }
}

/**
 * PATCH /api/billing/finalize/:id
 * Marks a pending cost record as BILLED or PAID.
 */
export async function finalizeCharge(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { status = 'BILLED' } = req.body;
    const record = await billingService.markChargesBilled(id, status);

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Cost record not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: `Charge finalized as ${status}`,
      data: record,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to finalize charge',
      error: error.message,
    });
  }
}

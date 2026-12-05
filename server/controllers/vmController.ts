import { Response } from 'express';
import { vmService } from '../services/vmService';
import { AuthRequest } from '../middleware/auth';

/**
 * GET /api/vms
 * Retrieve all VMs with optional search, provider, status, and priority query filters.
 */
export const getVMs = async (req: AuthRequest, res: Response) => {
  try {
    const { search, status, provider, priority } = req.query;

    const vms = await vmService.getAllVMs({
      search: typeof search === 'string' ? search : undefined,
      status: typeof status === 'string' ? status : undefined,
      provider: typeof provider === 'string' ? provider : undefined,
      priority: typeof priority === 'string' ? priority : undefined,
    });

    return res.json({
      success: true,
      data: vms,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve VMs',
      errors: [err.message],
    });
  }
};

/**
 * GET /api/vms/:id
 * Retrieve details, telemetry metrics, and recommendations for a single VM.
 */
export const getVMById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const vmData = await vmService.getVMById(id);

    if (!vmData) {
      return res.status(404).json({
        success: false,
        message: 'Virtual Machine not found',
      });
    }

    return res.json({
      success: true,
      data: vmData,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load VM details',
      errors: [err.message],
    });
  }
};

/**
 * POST /api/vms
 * Create and provision a new Virtual Machine instance.
 */
export const createVM = async (req: AuthRequest, res: Response) => {
  try {
    const {
      name,
      provider,
      region,
      operatingSystem,
      cpuCores,
      ramGB,
      storageGB,
      hourlyCost,
      status,
      priority,
      cpuUsage,
      ramUsage,
      storageUsage,
    } = req.body;

    // Request Validation
    const errors: string[] = [];
    if (!name || typeof name !== 'string' || !name.trim()) {
      errors.push('VM Name is required');
    }
    if (cpuCores !== undefined && Number(cpuCores) <= 0) {
      errors.push('CPU Cores must be a positive number');
    }
    if (ramGB !== undefined && Number(ramGB) <= 0) {
      errors.push('RAM must be a positive number');
    }
    if (storageGB !== undefined && Number(storageGB) <= 0) {
      errors.push('Storage must be a positive number');
    }
    if (hourlyCost !== undefined && Number(hourlyCost) < 0) {
      errors.push('Hourly Cost cannot be negative');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed for VM creation',
        errors,
      });
    }

    const newVM = await vmService.createVM(
      {
        name,
        provider,
        region,
        operatingSystem,
        cpuCores,
        ramGB,
        storageGB,
        hourlyCost,
        status,
        priority,
        cpuUsage,
        ramUsage,
        storageUsage,
      },
      req.user ? { name: req.user.name, role: req.user.role } : undefined
    );

    return res.status(201).json({
      success: true,
      message: 'VM created successfully',
      data: newVM,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to create VM',
      errors: [err.message],
    });
  }
};

/**
 * PUT /api/vms/:id
 * Update an existing Virtual Machine configuration.
 */
export const updateVM = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { hourlyCost, cpuCores, ramGB, storageGB, ...otherFields } = req.body;

    if (hourlyCost !== undefined && Number(hourlyCost) < 0) {
      return res.status(400).json({
        success: false,
        message: 'Hourly cost cannot be negative',
      });
    }

    const updated = await vmService.updateVM(
      id,
      {
        ...otherFields,
        ...(hourlyCost !== undefined ? { hourlyCost: Number(hourlyCost) } : {}),
        ...(cpuCores !== undefined ? { cpuCores: Number(cpuCores) } : {}),
        ...(ramGB !== undefined ? { ramGB: Number(ramGB) } : {}),
        ...(storageGB !== undefined ? { storageGB: Number(storageGB) } : {}),
      },
      req.user ? { name: req.user.name, role: req.user.role } : undefined
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'VM not found',
      });
    }

    return res.json({
      success: true,
      message: 'VM updated successfully',
      data: updated,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update VM',
      errors: [err.message],
    });
  }
};

/**
 * DELETE /api/vms/:id
 * Decommission and delete a Virtual Machine instance.
 */
export const deleteVM = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const deleted = await vmService.deleteVM(
      id,
      req.user ? { name: req.user.name, role: req.user.role } : undefined
    );

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'VM not found',
      });
    }

    return res.json({
      success: true,
      message: `VM ${deleted.name} deleted successfully`,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete VM',
      errors: [err.message],
    });
  }
};

/**
 * PATCH /api/vms/:id/start
 * Power on an existing VM.
 */
export const startVM = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const started = await vmService.startVM(
      id,
      req.user ? { name: req.user.name, role: req.user.role } : undefined
    );

    if (!started) {
      return res.status(404).json({
        success: false,
        message: 'VM not found',
      });
    }

    return res.json({
      success: true,
      message: `${started.name} started successfully`,
      data: started,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to start VM',
      errors: [err.message],
    });
  }
};

/**
 * PATCH /api/vms/:id/stop
 * Power down an existing VM.
 */
export const stopVM = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const stopped = await vmService.stopVM(
      id,
      req.user ? { name: req.user.name, role: req.user.role } : undefined
    );

    if (!stopped) {
      return res.status(404).json({
        success: false,
        message: 'VM not found',
      });
    }

    return res.json({
      success: true,
      message: `${stopped.name} stopped successfully`,
      data: stopped,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to stop VM',
      errors: [err.message],
    });
  }
};

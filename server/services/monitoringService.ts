import { Server as SocketIOServer } from 'socket.io';
import { database, VMEntity } from '../db/database';

let ioInstance: SocketIOServer | null = null;
let intervalTimer: NodeJS.Timeout | null = null;

export function initializeMonitoring(io: SocketIOServer) {
  ioInstance = io;

  io.on('connection', (socket) => {
    // Send initial snapshot on connect
    socket.emit('initial_state', {
      vms: database.vms.findMany(),
      timestamp: new Date().toISOString(),
    });
  });

  // Start periodic telemetry fluctuation loop (every 5 seconds)
  if (!intervalTimer) {
    intervalTimer = setInterval(() => {
      simulateMetricsTick();
    }, 5000);
  }
}

export function simulateMetricsTick() {
  const vms = database.vms.findMany();
  const updatedVMs: Array<{ id: string; cpu: number; ram: number; netIn: number; netOut: number }> = [];

  vms.forEach((vm) => {
    if (vm.status === 'RUNNING' || vm.status === 'WARNING' || vm.status === 'CRITICAL') {
      // Realistic variance between -4% and +4%
      const cpuDelta = (Math.random() * 8) - 4;
      const ramDelta = (Math.random() * 4) - 2;

      let newCpu = Math.max(5, Math.min(99, Math.round(vm.cpuUsage + cpuDelta)));
      let newRam = Math.max(10, Math.min(99, Math.round(vm.ramUsage + ramDelta)));

      // Status adjustment if thresholds crossed
      let newStatus: VMEntity['status'] = vm.status;
      if (newCpu >= 90 || newRam >= 90) {
        newStatus = 'CRITICAL';
      } else if (newCpu >= 80 || newRam >= 85) {
        newStatus = 'WARNING';
      } else {
        newStatus = 'RUNNING';
      }

      database.vms.update(vm.id, {
        cpuUsage: newCpu,
        ramUsage: newRam,
        status: newStatus,
      });

      const netIn = Math.floor(120 + Math.random() * 400);
      const netOut = Math.floor(180 + Math.random() * 500);

      // Record to metric history
      database.metrics.create({
        vmId: vm.id,
        cpuUsage: newCpu,
        ramUsage: newRam,
        storageUsage: vm.storageUsage,
        networkIn: netIn,
        networkOut: netOut,
        timestamp: new Date().toISOString(),
      });

      updatedVMs.push({
        id: vm.id,
        cpu: newCpu,
        ram: newRam,
        netIn,
        netOut,
      });
    }
  });

  // Broadcast update to all connected WebSocket clients
  if (ioInstance && updatedVMs.length > 0) {
    ioInstance.emit('vm_metrics_update', {
      updates: updatedVMs,
      timestamp: new Date().toISOString(),
    });
  }
}

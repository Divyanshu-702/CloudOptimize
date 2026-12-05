import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface MonthlyExportData {
  period: string;
  generatedAt: string;
  summary: {
    totalMonthlySpend: number;
    totalVMs: number;
    runningVMs: number;
    stoppedVMs: number;
    avgCpuUsage: number;
    avgRamUsage: number;
    totalPotentialSavings: number;
    activeOptimizationsCount: number;
  };
  providerBreakdown: Array<{
    provider: string;
    cost: number;
    vmCount: number;
    percentage: number;
  }>;
  vmUtilizationList: Array<{
    id: string;
    name: string;
    provider: string;
    instanceType: string;
    status: string;
    region: string;
    cpuUsage: number;
    ramUsage: number;
    diskSizeGB: number;
    monthlyCost: number;
  }>;
  optimizationsList: Array<{
    id: string;
    vmName: string;
    type: string;
    monthlySavings: number;
    impactScore: number;
  }>;
}

/**
 * Download Monthly Financial and Utilization Data as a CSV file.
 */
export function exportMonthlyCSV(data: MonthlyExportData, filename: string = 'monthly_cloud_report.csv') {
  const lines: string[] = [];

  // Header Section
  lines.push(`"OptiSched-X – Intelligent Hybrid Scheduling for Cloud Scheduler"`);
  lines.push(`"Monthly Financial & Resource Utilization Report"`);
  lines.push(`"Report Period","${data.period}"`);
  lines.push(`"Generated At","${data.generatedAt}"`);
  lines.push('');

  // Executive Summary Section
  lines.push(`"--- EXECUTIVE FINANCIAL SUMMARY ---"`);
  lines.push(`"Total Monthly Spend (INR)","₹${data.summary.totalMonthlySpend.toLocaleString()}"`);
  lines.push(`"Total Provisioned VMs","${data.summary.totalVMs}"`);
  lines.push(`"Active Running Nodes","${data.summary.runningVMs}"`);
  lines.push(`"Stopped / Idle Nodes","${data.summary.stoppedVMs}"`);
  lines.push(`"Fleet Average CPU Load","${data.summary.avgCpuUsage}%"`);
  lines.push(`"Fleet Average RAM Usage","${data.summary.avgRamUsage}%"`);
  lines.push(`"Identified Monthly Potential Savings","₹${data.summary.totalPotentialSavings.toLocaleString()}"`);
  lines.push('');

  // Provider Distribution Section
  lines.push(`"--- CLOUD PROVIDER COST ALLOCATION ---"`);
  lines.push(`"Provider","VM Count","Monthly Spend (INR)","Share (%)"`);
  data.providerBreakdown.forEach((p) => {
    lines.push(`"${p.provider}","${p.vmCount}","₹${p.cost.toLocaleString()}","${p.percentage}%"`);
  });
  lines.push('');

  // VM Resource Utilization Detail Table
  lines.push(`"--- RESOURCE UTILIZATION & NODE COST DETAIL ---"`);
  lines.push(
    `"VM Name","Provider","Instance Type","Region","Status","CPU Load (%)","RAM Usage (%)","Disk Size (GB)","Monthly Cost (INR)"`
  );
  data.vmUtilizationList.forEach((vm) => {
    lines.push(
      `"${vm.name}","${vm.provider}","${vm.instanceType}","${vm.region}","${vm.status}","${vm.cpuUsage}%","${vm.ramUsage}%","${vm.diskSizeGB} GB","₹${vm.monthlyCost.toLocaleString()}"`
    );
  });
  lines.push('');

  // Optimization Opportunities
  lines.push(`"--- COST OPTIMIZATION RECOMMENDATIONS ---"`);
  lines.push(`"VM Target","Recommendation Type","Monthly Savings (INR)","Impact Score"` );
  data.optimizationsList.forEach((opt) => {
    lines.push(`"${opt.vmName}","${opt.type}","₹${opt.monthlySavings.toLocaleString()}","${opt.impactScore}/10"`);
  });

  const csvContent = lines.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generate and download a executive PDF report.
 */
export function exportMonthlyPDF(data: MonthlyExportData, filename: string = 'monthly_cloud_report.pdf') {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const primaryBlue: [number, number, number] = [15, 23, 42]; // Slate-900
  const accentBlue: [number, number, number] = [37, 99, 235]; // Blue-600
  const emeraldGreen: [number, number, number] = [16, 185, 129]; // Emerald-500

  // 1. Title Banner Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('OPTISCHED-X ENTERPRISE', 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184); // Slate-400
  doc.text(`Intelligent Hybrid Scheduling for Cloud Scheduler — ${data.period}`, 14, 22);

  doc.setFontSize(8);
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, 160, 22);

  let currentY = 40;

  // 2. Executive Key Metrics Grid
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Executive Financial & Operational Summary', 14, currentY);
  currentY += 6;

  autoTable(doc, {
    startY: currentY,
    head: [['Metric Parameter', 'Value', 'Status / Benchmark']],
    body: [
      ['Total Monthly Cloud Spend', `₹${data.summary.totalMonthlySpend.toLocaleString()}`, 'Run-rate Spend'],
      ['Provisioned VM Count', `${data.summary.totalVMs} Nodes (${data.summary.runningVMs} Running, ${data.summary.stoppedVMs} Stopped)`, 'Active Capacity'],
      ['Average CPU Utilization', `${data.summary.avgCpuUsage}%`, data.summary.avgCpuUsage > 75 ? 'High Load' : 'Optimal Load'],
      ['Average RAM Utilization', `${data.summary.avgRamUsage}%`, 'Sustained Memory'],
      ['Potential Monthly Savings', `₹${data.summary.totalPotentialSavings.toLocaleString()}`, `${data.summary.activeOptimizationsCount} Optimization Targets`],
    ],
    theme: 'grid',
    headStyles: { fillColor: primaryBlue, textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 3 },
    margin: { left: 14, right: 14 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 10;

  // 3. Provider Cost Breakdown
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Cloud Provider Cost Distribution', 14, currentY);
  currentY += 6;

  autoTable(doc, {
    startY: currentY,
    head: [['Cloud Provider', 'VM Nodes', 'Monthly Spend (INR)', 'Share of Spend']],
    body: data.providerBreakdown.map((p) => [
      p.provider,
      `${p.vmCount} Nodes`,
      `₹${p.cost.toLocaleString()}`,
      `${p.percentage}%`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: accentBlue, textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 2.5 },
    margin: { left: 14, right: 14 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 10;

  // 4. Detailed VM Utilization Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Resource Utilization & Unit Node Costs', 14, currentY);
  currentY += 6;

  autoTable(doc, {
    startY: currentY,
    head: [['VM Name', 'Provider', 'Type', 'CPU %', 'RAM %', 'Disk', 'Status', 'Cost (INR)']],
    body: data.vmUtilizationList.map((vm) => [
      vm.name,
      vm.provider,
      vm.instanceType,
      `${vm.cpuUsage}%`,
      `${vm.ramUsage}%`,
      `${vm.diskSizeGB} GB`,
      vm.status,
      `₹${vm.monthlyCost.toLocaleString()}`,
    ]),
    theme: 'grid',
    headStyles: { fillColor: primaryBlue, textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 8, cellPadding: 2 },
    margin: { left: 14, right: 14 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 10;

  // Check page end room for optimizations
  if (currentY > 230) {
    doc.addPage();
    currentY = 20;
  }

  // 5. Optimization Opportunities Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Actionable Cost Optimization Opportunities', 14, currentY);
  currentY += 6;

  autoTable(doc, {
    startY: currentY,
    head: [['Target VM', 'Recommendation Type', 'Est. Monthly Savings', 'Impact Rating']],
    body: data.optimizationsList.map((opt) => [
      opt.vmName,
      opt.type,
      `₹${opt.monthlySavings.toLocaleString()}`,
      `${opt.impactScore}/10 High Priority`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: emeraldGreen, textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    margin: { left: 14, right: 14 },
  });

  // Footer / Security Note on all pages
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      'CONFIDENTIAL // OPTISCHED-X HYBRID CLOUD SCHEDULER & INFRASTRUCTURE REPORT',
      14,
      287
    );
    doc.text(`Page ${i} of ${totalPages}`, 180, 287);
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

import React, { useState } from 'react';
import { Download, Eye, FileSpreadsheet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ReportItem } from '../types';
import { ReportModal } from '../components/ReportModal';
import { ExportReportModal } from '../components/ExportReportModal';
import { reportService } from '../services/api';
import { exportMonthlyPDF, MonthlyExportData } from '../utils/exportUtils';

export const Reports: React.FC = () => {
  const { reports, showToast } = useApp();
  const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);

  const handleDownloadCSV = async (report: ReportItem) => {
    try {
      const response = await reportService.download(report.id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${report.title.toLowerCase().replace(/\s+/g, '_')}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      showToast(`Downloaded CSV: ${report.title}`, 'success');
    } catch {
      showToast('Failed to download CSV report', 'error');
    }
  };

  const handleDownloadPDF = async (report: ReportItem) => {
    try {
      const res = await reportService.getExportData();
      if (res.data?.success) {
        const exportData: MonthlyExportData = res.data.data;
        exportMonthlyPDF(exportData, `${report.title.toLowerCase().replace(/\s+/g, '_')}.pdf`);
        showToast(`Downloaded PDF: ${report.title}`, 'success');
      } else {
        showToast('Failed to prepare PDF data', 'error');
      }
    } catch {
      showToast('Failed to download PDF report', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white tracking-tight">Reports</h2>
          <p className="text-xs text-slate-400 mt-1">
            Inspect and export monthly financial breakdowns and compute utilization summaries.
          </p>
        </div>

        <button
          onClick={() => setIsExportModalOpen(true)}
          className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded-md transition-colors inline-flex items-center gap-1.5 shrink-0"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Export Monthly Data (CSV / PDF)</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {reports.map((rep) => (
          <div
            key={rep.id}
            className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-4 flex flex-col justify-between hover:border-slate-700 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500 font-mono">{rep.type}</span>
                <span className="text-slate-500 font-mono tabular-nums">{rep.fileSize}</span>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-white">{rep.title}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{rep.description}</p>
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Generated</span>
                <span className="text-slate-300 font-mono tabular-nums">{rep.generatedDate}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center gap-2">
              <button
                onClick={() => setSelectedReport(rep)}
                className="flex-1 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Eye className="w-3.5 h-3.5 text-slate-400" />
                <span>Preview</span>
              </button>

              <button
                onClick={() => handleDownloadCSV(rep)}
                className="px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-md text-xs font-mono transition-colors"
                title="Download CSV"
              >
                CSV
              </button>

              <button
                onClick={() => handleDownloadPDF(rep)}
                className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-mono inline-flex items-center gap-1 transition-colors"
                title="Download PDF"
              >
                <Download className="w-3 h-3" />
                PDF
              </button>
            </div>
          </div>
        ))}
      </div>

      <ReportModal
        report={selectedReport}
        isOpen={!!selectedReport}
        onClose={() => setSelectedReport(null)}
        onDownloadCSV={handleDownloadCSV}
        onDownloadPDF={handleDownloadPDF}
      />

      <ExportReportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />
    </div>
  );
};

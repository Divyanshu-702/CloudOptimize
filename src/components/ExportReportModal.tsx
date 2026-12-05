import React, { useState } from 'react';
import {
  FileText,
  Download,
  X,
  FileSpreadsheet,
  FileCode,
  Calendar,
  CheckCircle2,
  Layers,
  RefreshCw,
} from 'lucide-react';
import { reportService } from '../services/api';
import { exportMonthlyCSV, exportMonthlyPDF, MonthlyExportData } from '../utils/exportUtils';
import { useApp } from '../context/AppContext';

interface ExportReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExportReportModal: React.FC<ExportReportModalProps> = ({ isOpen, onClose }) => {
  const { showToast } = useApp();

  const [period, setPeriod] = useState<string>('September 2026');
  const [format, setFormat] = useState<'csv' | 'pdf'>('pdf');
  const [reportType, setReportType] = useState<'full' | 'financial' | 'utilization'>('full');
  const [includeOptimizations, setIncludeOptimizations] = useState<boolean>(true);
  const [includeBreakdown, setIncludeBreakdown] = useState<boolean>(true);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const res = await reportService.getExportData();
      if (!res.data?.success) {
        throw new Error(res.data?.message || 'Failed to fetch export data');
      }

      const exportData: MonthlyExportData = res.data.data;
      const cleanPeriodName = period.toLowerCase().replace(/\s+/g, '_');
      const filename = `cloud_report_${cleanPeriodName}_${Date.now()}`;

      if (format === 'csv') {
        exportMonthlyCSV(exportData, `${filename}.csv`);
        showToast(`CSV Report generated & downloaded for ${period}`, 'success');
      } else {
        exportMonthlyPDF(exportData, `${filename}.pdf`);
        showToast(`Executive PDF Report generated & downloaded for ${period}`, 'success');
      }

      onClose();
    } catch (err: any) {
      showToast(err.message || 'Failed to export report', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto font-sans">
      <div className="bg-slate-900 border border-slate-800 rounded-lg w-full max-w-xl shadow-2xl space-y-6 p-6 relative">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-start gap-3">
            <FileSpreadsheet className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-white tracking-tight">
                Export Monthly Report Data
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Download monthly financial allocations and compute utilization metrics in CSV or PDF format.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Options Form */}
        <div className="space-y-4">
          {/* 1. Month / Period Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-300 font-bold flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-400" /> Select Report Timeframe
            </label>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono focus:border-blue-500 focus:outline-none"
            >
              <option value="September 2026">September 2026 (Current Month)</option>
              <option value="August 2026">August 2026 (Previous Month)</option>
              <option value="July 2026">July 2026</option>
              <option value="Q3 2026 Summary">Q3 2026 Complete Quarter</option>
              <option value="Year to Date 2026">2026 Year-to-Date (YTD)</option>
            </select>
          </div>

          {/* 2. Format Selection (CSV vs PDF) */}
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-300 font-bold flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-400" /> Export File Format
            </label>
            <div className="grid grid-cols-2 gap-3 font-mono text-xs">
              {/* PDF Option */}
              <div
                onClick={() => setFormat('pdf')}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all space-y-1 ${
                  format === 'pdf'
                    ? 'bg-emerald-950/40 border-emerald-500 text-white shadow-md ring-1 ring-emerald-500'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold flex items-center gap-1.5 text-emerald-400">
                    <FileText className="w-4 h-4" /> Executive PDF Document
                  </span>
                  {format === 'pdf' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                </div>
                <p className="text-[11px] font-sans text-slate-400">
                  Formatted PDF with executive tables, provider charts, and confidential header banners.
                </p>
              </div>

              {/* CSV Option */}
              <div
                onClick={() => setFormat('csv')}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all space-y-1 ${
                  format === 'csv'
                    ? 'bg-blue-950/40 border-blue-500 text-white shadow-md ring-1 ring-blue-500'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold flex items-center gap-1.5 text-blue-400">
                    <FileSpreadsheet className="w-4 h-4" /> CSV Data Spreadsheet
                  </span>
                  {format === 'csv' && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
                </div>
                <p className="text-[11px] font-sans text-slate-400">
                  Raw data rows for Excel, Google Sheets, or custom financial analytics tools.
                </p>
              </div>
            </div>
          </div>

          {/* 3. Included Content Sections */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2.5 font-mono text-xs">
            <span className="text-slate-300 font-bold block text-[11px] uppercase tracking-wider">
              Included Content Modules
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-400 text-[11px]">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeBreakdown}
                  onChange={(e) => setIncludeBreakdown(e.target.checked)}
                  className="rounded border-slate-800 text-emerald-500 focus:ring-0"
                />
                <span>Cloud Provider Cost Breakdown</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeOptimizations}
                  onChange={(e) => setIncludeOptimizations(e.target.checked)}
                  className="rounded border-slate-800 text-emerald-500 focus:ring-0"
                />
                <span>Optimization Opportunities</span>
              </label>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-bold rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold rounded-xl transition-all shadow-md flex items-center gap-2"
          >
            {isExporting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" /> Generating File...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" /> Download {format.toUpperCase()} Report
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

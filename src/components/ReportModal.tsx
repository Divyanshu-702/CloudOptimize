import React from 'react';
import { X, FileText, Download, FileSpreadsheet } from 'lucide-react';
import { ReportItem } from '../types';

interface ReportModalProps {
  report: ReportItem | null;
  isOpen: boolean;
  onClose: () => void;
  onDownloadCSV: (report: ReportItem) => void;
  onDownloadPDF: (report: ReportItem) => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  report,
  isOpen,
  onClose,
  onDownloadCSV,
  onDownloadPDF,
}) => {
  if (!isOpen || !report) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 font-sans">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-slate-200">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-emerald-950 text-emerald-400 border border-emerald-800 rounded-lg">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white font-mono">{report.title}</h3>
              <p className="text-[11px] text-slate-400">Generated on {report.generatedDate} · {report.fileSize}</p>
            </div>
          </div>

          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">Executive Summary</span>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">{report.summary}</p>
          </div>

          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">Key Metric Highlights</span>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
              {Object.entries(report.metrics).map(([key, val]) => (
                <div key={key} className="bg-slate-900 p-2 rounded border border-slate-800">
                  <span className="text-[10px] text-slate-500 block truncate">{key}</span>
                  <span className="font-bold text-white text-xs">{val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end gap-2 font-mono">
          <button
            onClick={onClose}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-colors"
          >
            Close
          </button>
          <button
            onClick={() => onDownloadCSV(report)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition-colors shadow-sm flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => onDownloadPDF(report)}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold transition-colors shadow-sm flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileSearch, ArrowUpRight, Fingerprint } from 'lucide-react';
import { ImageStatusBadge, normalizeImageDetectionStatus, StatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';
import type { AnalysisRecord } from '../types';

export function ReportsPage() {
  const [items, setItems] = useState<AnalysisRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getHistory()
      .then((res) => setItems(res.items))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#00E5FF]">
          <FileSearch className="h-3.5 w-3.5" />
          Forensic Dossiers
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FF] mt-1">
          Forensic Verification Reports
        </h1>
        <p className="text-sm text-[#8994A8] mt-1">
          Browse and export court-ready structured PDF dossiers generated directly from backend evidence records.
        </p>
      </div>

      {loading ? (
        <div className="forensic-panel rounded-2xl p-10 text-center text-xs text-[#8994A8]">
          Loading generated reports...
        </div>
      ) : items.length === 0 ? (
        <div className="forensic-panel rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#F5F7FF]">No forensic reports available yet</p>
          <p className="text-xs text-[#8994A8]">Run an analysis to generate an inspectable dossier and PDF report.</p>
          <Link
            to="/dashboard/analyze"
            className="inline-flex items-center gap-2 rounded-xl border border-[#00E5FF]/40 bg-[#00E5FF]/12 px-4 py-2 text-xs font-semibold text-[#00E5FF]"
          >
            Start New Verification
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map((item) => (
            <div key={item.id} className="forensic-panel forensic-panel-hover rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="font-mono text-[11px] text-[#00E5FF]">{item.id}</span>
                  <h3 className="font-display text-base font-bold text-[#F5F7FF] truncate mt-0.5">
                    {item.file_name}
                  </h3>
                  <p className="font-mono text-[11px] text-[#8994A8] mt-0.5">
                    {item.media_type.toUpperCase()} • {new Date(item.created_at).toLocaleString()}
                  </p>
                </div>
                {item.media_type === 'image' && normalizeImageDetectionStatus(item.details?.detection_status) ? (
                  <ImageStatusBadge
                    status={normalizeImageDetectionStatus(item.details?.detection_status)!}
                    size="sm"
                  />
                ) : (
                  <StatusBadge status={item.final_status} size="sm" />
                )}
              </div>

              <p className="text-xs text-[#C7D2E5] line-clamp-2">{item.status_reason}</p>

              <div className="rounded-lg border border-[#1E2C47] bg-[#080D19]/80 px-3 py-2 flex items-center gap-2 font-mono text-[11px] text-[#8994A8]">
                <Fingerprint className="h-3.5 w-3.5 text-[#00E5FF] shrink-0" />
                <span className="truncate">{item.sha256_hash}</span>
              </div>

              <div className="flex items-center justify-between pt-1">
                <Link
                  to={`/dashboard/report/${item.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00E5FF] hover:underline"
                >
                  Open Full Report
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => api.downloadPdfReport(item.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#00E5FF]/35 bg-[#00E5FF]/10 px-3 py-1.5 text-xs font-semibold text-[#00E5FF] hover:bg-[#00E5FF]/20 transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

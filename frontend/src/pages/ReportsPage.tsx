import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Download, FileCode2, FileSearch, Fingerprint, ShieldCheck } from 'lucide-react';
import { ImageStatusBadge, normalizeImageDetectionStatus, StatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';
import type { AnalysisRecord } from '../types';

interface AuditEntry {
  id: number;
  user_id: string;
  action: string;
  target_id: string | null;
  summary: string;
  created_at: string;
}

export function ReportsPage() {
  const [items, setItems] = useState<AnalysisRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.getHistory().then((res) => res.items).catch(() => []),
      api.getAuditLogs(50).then((res) => res.items).catch(() => []),
    ])
      .then(([hist, logs]) => {
        setItems(hist);
        setAuditLogs(logs);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#C8A252]">
          <FileSearch className="h-3.5 w-3.5" />
          Forensic Dossiers &amp; Audit Trail
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F4F6] mt-1">
          Case Dossiers &amp; Chain of Custody
        </h1>
        <p className="text-sm text-[#9AA6B2] mt-1">
          Export court-ready PDF dossiers, tamper-evident JSON evidence bundles, and review the immutable audit trail.
        </p>
      </div>

      {loading ? (
        <div className="forensic-panel rounded-lg p-10 text-center text-xs text-[#9AA6B2]">
          Loading generated reports...
        </div>
      ) : items.length === 0 ? (
        <div className="forensic-panel rounded-lg p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#F2F4F6]">No forensic reports available yet</p>
          <p className="text-xs text-[#9AA6B2]">Run an analysis to generate an inspectable dossier and PDF report.</p>
          <Link
            to="/dashboard/analyze"
            className="inline-flex items-center gap-2 rounded-md border border-[#109868]/60 bg-[#00734B] px-4 py-2 text-xs font-semibold text-[#F2F4F6]"
          >
            Submit Evidence
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map((item) => (
            <div key={item.id} className="forensic-panel forensic-panel-hover rounded-lg p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="font-mono text-[11px] text-[#C8A252]">{item.id}</span>
                  <h3 className="font-display text-base font-bold text-[#F2F4F6] truncate mt-0.5">
                    {item.file_name}
                  </h3>
                  <p className="font-mono text-[11px] text-[#9AA6B2] mt-0.5">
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

              <p className="text-xs text-[#C7D0DA] line-clamp-2">{item.status_reason}</p>

              <div className="rounded border border-[#232C36] bg-[#0B0E11] px-3 py-2 flex items-center gap-2 font-mono text-[11px] text-[#9AA6B2]">
                <Fingerprint className="h-3.5 w-3.5 text-[#C8A252] shrink-0" />
                <span className="truncate">{item.sha256_hash}</span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <Link
                  to={`/dashboard/report/${item.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#C8A252] hover:underline"
                >
                  Open Full Report
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await api.downloadEvidenceBundle(item.id);
                      loadData();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#C8A252]/40 bg-[#C8A252]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#C8A252] hover:bg-[#C8A252]/20 transition"
                  >
                    <FileCode2 className="h-3.5 w-3.5" />
                    JSON Bundle
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.downloadPdfReport(item.id);
                      loadData();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#109868]/60 bg-[#00734B] px-3 py-1.5 text-[11px] font-semibold text-[#F2F4F6] hover:bg-[#008A5B] transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF Dossier
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Immutable Chain-of-Custody Audit Trail */}
      <div className="forensic-panel rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#232C36] pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#C8A252]" />
            <h2 className="font-display text-base font-semibold text-[#F2F4F6]">
              Chain-of-Custody Audit Log
            </h2>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#9AA6B2] tabular-nums">
            {auditLogs.length} recorded event(s)
          </span>
        </div>

        {auditLogs.length === 0 ? (
          <p className="text-xs text-[#9AA6B2] py-4">
            No export or deletion events recorded yet. PDF dossier exports, JSON bundle downloads, and evidence deletions are automatically logged here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#232C36] text-[10px] font-mono uppercase tracking-wider text-[#6B7785]">
                <tr>
                  <th className="py-2 pr-4">Timestamp (UTC)</th>
                  <th className="py-2 pr-4">Action</th>
                  <th className="py-2 pr-4">Target ID</th>
                  <th className="py-2">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232C36]">
                {auditLogs.map((entry) => (
                  <tr key={entry.id} className="text-[#C7D0DA]">
                    <td className="py-2.5 pr-4 font-mono text-[11px] whitespace-nowrap tabular-nums">
                      {new Date(entry.created_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-[#C8A252] whitespace-nowrap">
                      {entry.action}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] whitespace-nowrap">
                      {entry.target_id || '—'}
                    </td>
                    <td className="py-2.5">{entry.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

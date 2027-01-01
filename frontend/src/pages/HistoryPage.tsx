import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpDown,
  Download,
  ExternalLink,
  History as HistoryIcon,
  Search,
  Trash2,
} from 'lucide-react';
import { ImageStatusBadge, normalizeImageDetectionStatus, StatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';
import type { AnalysisRecord } from '../types';

export function HistoryPage() {
  const [items, setItems] = useState<AnalysisRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [mediaFilter, setMediaFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getHistory({
        search: search || undefined,
        media_type: mediaFilter,
        final_status: statusFilter,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analysis history.');
    } finally {
      setLoading(false);
    }
  }, [search, mediaFilter, statusFilter, sortBy, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(loadHistory, 200);
    return () => clearTimeout(timer);
  }, [loadHistory]);

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Permanently delete forensic record '${name}' (${id}) and its isolated evidence file?`)) {
      return;
    }
    setDeletingId(id);
    try {
      await api.deleteAnalysis(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'File Name', 'Media Type', 'Status', 'Prediction', 'Confidence', 'SHA-256', 'Created At'];
    const escapeCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = items.map((i) =>
      [i.id, i.file_name, i.media_type, i.final_status, i.model_prediction, i.confidence_score ?? '', i.sha256_hash, i.created_at]
        .map(escapeCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VerifyX_Evidence_Log_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#C8A252]">
            <HistoryIcon className="h-3.5 w-3.5" />
            Chain-of-Custody Ledger
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F4F6] mt-1">
            Analysis History
          </h1>
          <p className="text-sm text-[#9AA6B2] mt-1">
            Search, filter, sort, inspect forensic dossiers, export PDF reports, or securely purge evidence.
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-md border border-[#C8A252]/45 bg-[#12171D] px-4 py-2 text-xs font-semibold text-[#C8A252] hover:bg-[#C8A252]/12 transition shrink-0"
          >
            <Download className="h-4 w-4" />
            Export Log (CSV)
          </button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="forensic-panel rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="h-4 w-4 text-[#9AA6B2] absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search filename, report ID, or SHA-256..."
            className="w-full rounded-xl border border-[#303C49] bg-[#0B0E11] pl-10 pr-3.5 py-2 text-xs text-[#F2F4F6] placeholder:text-[#526079] focus:border-[#C8A252]/60 focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <select
            value={mediaFilter}
            onChange={(e) => setMediaFilter(e.target.value)}
            className="w-full rounded-xl border border-[#303C49] bg-[#0B0E11] px-3 py-2 text-xs text-[#F2F4F6] focus:border-[#C8A252]/60 focus:outline-none"
          >
            <option value="all">All Media</option>
            <option value="image">Image</option>
            <option value="video">Video</option>
            <option value="audio">Audio</option>
            <option value="document">Document</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-[#303C49] bg-[#0B0E11] px-3 py-2 text-xs text-[#F2F4F6] focus:border-[#C8A252]/60 focus:outline-none"
          >
            <option value="all">All Verdicts</option>
            <option value="VERIFIED">VERIFIED</option>
            <option value="SUSPICIOUS">SUSPICIOUS</option>
            <option value="UNABLE TO VERIFY">UNABLE TO VERIFY</option>
          </select>
        </div>

        <div className="md:col-span-3 flex gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="flex-1 rounded-xl border border-[#303C49] bg-[#0B0E11] px-3 py-2 text-xs text-[#F2F4F6] focus:border-[#C8A252]/60 focus:outline-none"
          >
            <option value="created_at">Sort: Date</option>
            <option value="file_name">Sort: File Name</option>
            <option value="media_type">Sort: Media</option>
            <option value="final_status">Sort: Status</option>
          </select>
          <button
            type="button"
            onClick={() => setSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'))}
            className="inline-flex items-center gap-1 rounded-xl border border-[#303C49] bg-[#0B0E11] px-3 py-2 text-xs text-[#C8A252] hover:border-[#C8A252]/40"
            title="Toggle Sort Direction"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {sortOrder.toUpperCase()}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#D64545]/45 bg-[#D64545]/10 px-4 py-3 text-xs text-[#D64545] flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results Table */}
      <div className="forensic-panel rounded-2xl p-5">
        {loading ? (
          <p className="text-center py-8 text-xs text-[#9AA6B2]">Querying forensic database...</p>
        ) : items.length === 0 ? (
          <div className="text-center py-10 space-y-2">
            <p className="text-sm font-medium text-[#F2F4F6]">No matching records found</p>
            <p className="text-xs text-[#9AA6B2]">Adjust your search filters or run a new verification.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#232C36] font-mono uppercase text-[11px] text-[#9AA6B2]">
                  <th className="py-3 pr-4">File Name</th>
                  <th className="py-3 pr-4">Media</th>
                  <th className="py-3 pr-4">Analysis Date</th>
                  <th className="py-3 pr-4">Final Status</th>
                  <th className="py-3 pr-4">AI Model</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#17233B]">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#161C23]/60 transition">
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-[#F2F4F6] max-w-[230px] truncate">{item.file_name}</p>
                      <p className="font-mono text-[10px] text-[#9AA6B2]">{item.id}</p>
                    </td>
                    <td className="py-3.5 pr-4 font-mono uppercase text-[#9AA6B2]">{item.media_type}</td>
                    <td className="py-3.5 pr-4 font-mono text-[#C7D0DA]">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                    <td className="py-3.5 pr-4">
                      {item.media_type === 'image' && normalizeImageDetectionStatus(item.details?.detection_status) ? (
                        <div className="space-y-1">
                          <ImageStatusBadge
                            status={normalizeImageDetectionStatus(item.details?.detection_status)!}
                            size="sm"
                          />
                          <p className="font-mono text-[10px] text-[#6E7E9C]">
                            Prov: {item.final_status === 'UNABLE TO VERIFY' ? 'No Signature' : item.final_status}
                          </p>
                        </div>
                      ) : (
                        <StatusBadge status={item.final_status} size="sm" />
                      )}
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-[11px] text-[#9AA6B2] max-w-[240px] truncate">
                      {item.ai_model_used}
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/dashboard/report/${item.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#303C49] bg-[#0B0E11] px-2.5 py-1.5 text-[11px] text-[#C8A252] hover:border-[#C8A252]/50"
                        >
                          <ExternalLink className="h-3 w-3" />
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => api.downloadPdfReport(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#303C49] bg-[#0B0E11] px-2.5 py-1.5 text-[11px] text-[#F2F4F6] hover:border-[#C8A252]/50"
                          title="Download PDF Report"
                        >
                          <Download className="h-3 w-3" />
                          PDF
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => handleDelete(item.id, item.file_name)}
                          className="inline-flex items-center rounded-lg border border-[#303C49] bg-[#0B0E11] p-1.5 text-[#9AA6B2] hover:border-[#D64545]/50 hover:text-[#D64545] disabled:opacity-40"
                          title="Secure Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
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

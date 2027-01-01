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

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#00E5FF]">
          <HistoryIcon className="h-3.5 w-3.5" />
          Chain-of-Custody Ledger
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FF] mt-1">
          Analysis History
        </h1>
        <p className="text-sm text-[#8994A8] mt-1">
          Search, filter, sort, inspect forensic dossiers, export PDF reports, or securely purge evidence.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="forensic-panel rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="h-4 w-4 text-[#8994A8] absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search filename, report ID, or SHA-256..."
            className="w-full rounded-xl border border-[#22314F] bg-[#080D19] pl-10 pr-3.5 py-2 text-xs text-[#F5F7FF] placeholder:text-[#526079] focus:border-[#00E5FF]/60 focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <select
            value={mediaFilter}
            onChange={(e) => setMediaFilter(e.target.value)}
            className="w-full rounded-xl border border-[#22314F] bg-[#080D19] px-3 py-2 text-xs text-[#F5F7FF] focus:border-[#00E5FF]/60 focus:outline-none"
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
            className="w-full rounded-xl border border-[#22314F] bg-[#080D19] px-3 py-2 text-xs text-[#F5F7FF] focus:border-[#00E5FF]/60 focus:outline-none"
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
            className="flex-1 rounded-xl border border-[#22314F] bg-[#080D19] px-3 py-2 text-xs text-[#F5F7FF] focus:border-[#00E5FF]/60 focus:outline-none"
          >
            <option value="created_at">Sort: Date</option>
            <option value="file_name">Sort: File Name</option>
            <option value="media_type">Sort: Media</option>
            <option value="final_status">Sort: Status</option>
          </select>
          <button
            type="button"
            onClick={() => setSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'))}
            className="inline-flex items-center gap-1 rounded-xl border border-[#22314F] bg-[#080D19] px-3 py-2 text-xs text-[#00E5FF] hover:border-[#00E5FF]/40"
            title="Toggle Sort Direction"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {sortOrder.toUpperCase()}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FF4D67]/45 bg-[#FF4D67]/10 px-4 py-3 text-xs text-[#FF4D67] flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results Table */}
      <div className="forensic-panel rounded-2xl p-5">
        {loading ? (
          <p className="text-center py-8 text-xs text-[#8994A8]">Querying forensic database...</p>
        ) : items.length === 0 ? (
          <div className="text-center py-10 space-y-2">
            <p className="text-sm font-medium text-[#F5F7FF]">No matching records found</p>
            <p className="text-xs text-[#8994A8]">Adjust your search filters or run a new verification.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1E2E4A] font-mono uppercase text-[11px] text-[#8994A8]">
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
                  <tr key={item.id} className="hover:bg-[#131E30]/60 transition">
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-[#F5F7FF] max-w-[230px] truncate">{item.file_name}</p>
                      <p className="font-mono text-[10px] text-[#8994A8]">{item.id}</p>
                    </td>
                    <td className="py-3.5 pr-4 font-mono uppercase text-[#8994A8]">{item.media_type}</td>
                    <td className="py-3.5 pr-4 font-mono text-[#C7D2E5]">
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
                    <td className="py-3.5 pr-4 font-mono text-[11px] text-[#8994A8] max-w-[240px] truncate">
                      {item.ai_model_used}
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/dashboard/report/${item.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#243452] bg-[#080D19] px-2.5 py-1.5 text-[11px] text-[#00E5FF] hover:border-[#00E5FF]/50"
                        >
                          <ExternalLink className="h-3 w-3" />
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => api.downloadPdfReport(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#243452] bg-[#080D19] px-2.5 py-1.5 text-[11px] text-[#F5F7FF] hover:border-[#00E5FF]/50"
                          title="Download PDF Report"
                        >
                          <Download className="h-3 w-3" />
                          PDF
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => handleDelete(item.id, item.file_name)}
                          className="inline-flex items-center rounded-lg border border-[#243452] bg-[#080D19] p-1.5 text-[#8994A8] hover:border-[#FF4D67]/50 hover:text-[#FF4D67] disabled:opacity-40"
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

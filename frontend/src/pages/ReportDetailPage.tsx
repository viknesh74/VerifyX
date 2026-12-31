import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { AnalysisReportView } from '../components/AnalysisReportView';
import { api } from '../services/api';
import type { AnalysisRecord } from '../types';

export function ReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [record, setRecord] = useState<AnalysisRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getAnalysis(id)
      .then(setRecord)
      .catch((err) => setError(err instanceof Error ? err.message : 'Report not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard/history"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#8994A8] hover:text-[#00E5FF] transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Analysis History
        </Link>
      </div>

      {loading && (
        <div className="forensic-panel rounded-2xl p-10 text-center text-xs text-[#8994A8]">
          Loading forensic dossier {id}...
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#FF4D67]/45 bg-[#FF4D67]/10 px-4 py-3 text-sm text-[#FF4D67] flex items-center gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {record && <AnalysisReportView record={record} />}
    </div>
  );
}

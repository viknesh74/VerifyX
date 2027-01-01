import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  FileSearch,
  HelpCircle,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ImageStatusBadge, normalizeImageDetectionStatus, StatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';
import type { DashboardStatistics } from '../types';

export function OverviewPage() {
  const [stats, setStats] = useState<DashboardStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getDashboardStats()
      .then(setStats)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard data'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="forensic-panel rounded-2xl p-12 text-center text-sm text-[#9AA6B2]">
        Loading live telemetry from VerifyX backend...
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="rounded-2xl border border-[#D64545]/40 bg-[#D64545]/10 p-6 text-sm text-[#D64545] flex items-center gap-3">
        <AlertCircle className="h-5 w-5 shrink-0" />
        <span>{error || 'Could not retrieve dashboard statistics.'}</span>
      </div>
    );
  }

  const cards = [
    {
      label: 'Total Files Analysed',
      value: stats.total_analyzed,
      icon: FileSearch,
      accent: '#C8A252',
      note: 'All verified evidence records',
    },
    {
      label: 'Verified Files',
      value: stats.verified_count,
      icon: CheckCircle2,
      accent: '#16A36E',
      note: 'Provenance or integrity intact',
    },
    {
      label: 'Suspicious Files',
      value: stats.suspicious_count,
      icon: ShieldAlert,
      accent: '#D64545',
      note: 'AI or integrity flags detected',
    },
    {
      label: 'Unable to Verify',
      value: stats.unable_to_verify_count,
      icon: HelpCircle,
      accent: '#D49B38',
      note: 'Insufficient provenance evidence',
    },
  ];

  const MEDIA_COLORS: Record<string, string> = {
    image: '#C8A252',
    video: '#00734B',
    audio: '#16A36E',
    document: '#D49B38',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F4F6]">
            Forensic Intelligence Overview
          </h1>
          <p className="text-sm text-[#9AA6B2] mt-1">
            Real-time statistics computed directly from your isolated SQLite evidence ledger.
          </p>
        </div>
        <Link
          to="/dashboard/analyze"
          className="inline-flex items-center gap-2 rounded-xl bg-[#00734B] px-5 py-2.5 text-sm font-bold text-[#F2F4F6] shadow-panel-sm hover:brightness-110 transition"
        >
          <PlusCircle className="h-4 w-4" />
          New Analysis
        </Link>
      </div>

      {stats.contains_demo_samples && (
        <div className="rounded-xl border border-[#D49B38]/40 bg-[#D49B38]/10 px-4 py-3 text-xs text-[#FFD58A] flex items-center gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 text-[#D49B38]" />
          <span>
            Your workspace contains items labelled <strong>DEMO SAMPLE</strong>. Upload real evidence files to inspect live AI detections.
          </span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="forensic-panel forensic-panel-hover rounded-2xl p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-[#9AA6B2]">{c.label}</p>
                  <p className="font-display text-3xl font-bold text-[#F2F4F6] mt-2">{c.value}</p>
                </div>
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl border"
                  style={{
                    borderColor: `${c.accent}44`,
                    backgroundColor: `${c.accent}12`,
                    color: c.accent,
                  }}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="text-[11px] text-[#9AA6B2] mt-3 font-mono">{c.note}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 forensic-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#F2F4F6]">
              Detection Timeline by Verdict
            </h2>
            <span className="font-mono text-[11px] text-[#9AA6B2]">Last 14 Active Days</span>
          </div>
          {stats.timeline.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-[#9AA6B2] border border-dashed border-[#303C49] rounded-xl">
              No analysis activity recorded yet. Submit an image, video, audio, or PDF to begin.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.timeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E2B45" />
                  <XAxis dataKey="date" stroke="#9AA6B2" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#9AA6B2" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#12171D',
                      borderColor: '#C8A25244',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="verified"
                    stackId="1"
                    stroke="#16A36E"
                    fill="#16A36E33"
                    name="Verified"
                  />
                  <Area
                    type="monotone"
                    dataKey="suspicious"
                    stackId="1"
                    stroke="#D64545"
                    fill="#D6454533"
                    name="Suspicious"
                  />
                  <Area
                    type="monotone"
                    dataKey="unable_to_verify"
                    stackId="1"
                    stroke="#D49B38"
                    fill="#D49B3833"
                    name="Unable to Verify"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 forensic-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#F2F4F6]">
              Media Category Distribution
            </h2>
            <span className="font-mono text-[11px] text-[#9AA6B2]">By Modality</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.media_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2B45" />
                <XAxis dataKey="category" stroke="#9AA6B2" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#9AA6B2" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#12171D',
                    borderColor: '#C8A25244',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Files Analysed" radius={[6, 6, 0, 0]}>
                  {stats.media_distribution.map((entry) => (
                    <Cell key={entry.key} fill={MEDIA_COLORS[entry.key] || '#C8A252'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="forensic-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#F2F4F6]">
            Recent Forensic Analyses
          </h2>
          <Link to="/dashboard/history" className="text-xs text-[#C8A252] hover:underline">
            View Full History →
          </Link>
        </div>

        {stats.recent_analyses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#303C49] p-8 text-center space-y-3">
            <ShieldCheck className="h-8 w-8 text-[#C8A252] mx-auto" />
            <p className="text-sm text-[#F2F4F6] font-medium">No analyses executed yet</p>
            <p className="text-xs text-[#9AA6B2] max-w-md mx-auto">
              Start by uploading an image, video, audio recording, or PDF document in one of the verification modules.
            </p>
            <Link
              to="/dashboard/analyze"
              className="inline-flex items-center gap-2 rounded-xl border border-[#C8A252]/40 bg-[#C8A252]/12 px-4 py-2 text-xs font-semibold text-[#C8A252] hover:bg-[#C8A252]/20 transition"
            >
              Launch First Verification
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#232C36] font-mono uppercase text-[11px] text-[#9AA6B2]">
                  <th className="py-2.5 pr-4">Report ID</th>
                  <th className="py-2.5 pr-4">File</th>
                  <th className="py-2.5 pr-4">Modality</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Prediction</th>
                  <th className="py-2.5 text-right">Dossier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#17233B]">
                {stats.recent_analyses.map((item) => (
                  <tr key={item.id} className="hover:bg-[#161C23]/60 transition">
                    <td className="py-3 pr-4 font-mono text-[#C8A252]">{item.id}</td>
                    <td className="py-3 pr-4 font-medium text-[#F2F4F6] max-w-[220px] truncate">
                      {item.file_name}
                    </td>
                    <td className="py-3 pr-4 font-mono uppercase text-[#9AA6B2]">
                      {item.media_type}
                    </td>
                    <td className="py-3 pr-4">
                      {item.media_type === 'image' && normalizeImageDetectionStatus(item.detection_status) ? (
                        <ImageStatusBadge
                          status={normalizeImageDetectionStatus(item.detection_status)!}
                          size="sm"
                        />
                      ) : (
                        <StatusBadge status={item.final_status} size="sm" />
                      )}
                    </td>
                    <td className="py-3 pr-4 text-[#C7D0DA]">
                      {item.model_prediction}
                      {item.confidence_score != null ? ` (${item.confidence_score.toFixed(1)}%)` : ''}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        to={`/dashboard/report/${item.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#303C49] bg-[#0B0E11] px-2.5 py-1 text-[11px] text-[#C8A252] hover:border-[#C8A252]/50"
                      >
                        Inspect
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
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

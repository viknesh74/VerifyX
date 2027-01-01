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
      <div className="forensic-panel rounded-2xl p-12 text-center text-sm text-[#8994A8]">
        Loading live telemetry from VerifyX backend...
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="rounded-2xl border border-[#FF4D67]/40 bg-[#FF4D67]/10 p-6 text-sm text-[#FF4D67] flex items-center gap-3">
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
      accent: '#00E5FF',
      note: 'All verified evidence records',
    },
    {
      label: 'Verified Files',
      value: stats.verified_count,
      icon: CheckCircle2,
      accent: '#23D5A0',
      note: 'Provenance or integrity intact',
    },
    {
      label: 'Suspicious Files',
      value: stats.suspicious_count,
      icon: ShieldAlert,
      accent: '#FF4D67',
      note: 'AI or integrity flags detected',
    },
    {
      label: 'Unable to Verify',
      value: stats.unable_to_verify_count,
      icon: HelpCircle,
      accent: '#FFB547',
      note: 'Insufficient provenance evidence',
    },
  ];

  const MEDIA_COLORS: Record<string, string> = {
    image: '#00E5FF',
    video: '#3867FF',
    audio: '#23D5A0',
    document: '#FFB547',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FF]">
            Forensic Intelligence Overview
          </h1>
          <p className="text-sm text-[#8994A8] mt-1">
            Real-time statistics computed directly from your isolated SQLite evidence ledger.
          </p>
        </div>
        <Link
          to="/dashboard/analyze"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#3867FF] px-5 py-2.5 text-sm font-bold text-[#080D19] shadow-glow-sm hover:brightness-110 transition"
        >
          <PlusCircle className="h-4 w-4" />
          New Analysis
        </Link>
      </div>

      {stats.contains_demo_samples && (
        <div className="rounded-xl border border-[#FFB547]/40 bg-[#FFB547]/10 px-4 py-3 text-xs text-[#FFD58A] flex items-center gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 text-[#FFB547]" />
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
                  <p className="text-xs font-medium text-[#8994A8]">{c.label}</p>
                  <p className="font-display text-3xl font-bold text-[#F5F7FF] mt-2">{c.value}</p>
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
              <p className="text-[11px] text-[#8994A8] mt-3 font-mono">{c.note}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 forensic-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#F5F7FF]">
              Detection Timeline by Verdict
            </h2>
            <span className="font-mono text-[11px] text-[#8994A8]">Last 14 Active Days</span>
          </div>
          {stats.timeline.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-[#8994A8] border border-dashed border-[#22314F] rounded-xl">
              No analysis activity recorded yet. Submit an image, video, audio, or PDF to begin.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.timeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E2B45" />
                  <XAxis dataKey="date" stroke="#8994A8" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#8994A8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101827',
                      borderColor: '#00E5FF44',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="verified"
                    stackId="1"
                    stroke="#23D5A0"
                    fill="#23D5A033"
                    name="Verified"
                  />
                  <Area
                    type="monotone"
                    dataKey="suspicious"
                    stackId="1"
                    stroke="#FF4D67"
                    fill="#FF4D6733"
                    name="Suspicious"
                  />
                  <Area
                    type="monotone"
                    dataKey="unable_to_verify"
                    stackId="1"
                    stroke="#FFB547"
                    fill="#FFB54733"
                    name="Unable to Verify"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 forensic-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#F5F7FF]">
              Media Category Distribution
            </h2>
            <span className="font-mono text-[11px] text-[#8994A8]">By Modality</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.media_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2B45" />
                <XAxis dataKey="category" stroke="#8994A8" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#8994A8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101827',
                    borderColor: '#00E5FF44',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Files Analysed" radius={[6, 6, 0, 0]}>
                  {stats.media_distribution.map((entry) => (
                    <Cell key={entry.key} fill={MEDIA_COLORS[entry.key] || '#00E5FF'} />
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
          <h2 className="font-display text-base font-semibold text-[#F5F7FF]">
            Recent Forensic Analyses
          </h2>
          <Link to="/dashboard/history" className="text-xs text-[#00E5FF] hover:underline">
            View Full History →
          </Link>
        </div>

        {stats.recent_analyses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#22314F] p-8 text-center space-y-3">
            <ShieldCheck className="h-8 w-8 text-[#00E5FF] mx-auto" />
            <p className="text-sm text-[#F5F7FF] font-medium">No analyses executed yet</p>
            <p className="text-xs text-[#8994A8] max-w-md mx-auto">
              Start by uploading an image, video, audio recording, or PDF document in one of the verification modules.
            </p>
            <Link
              to="/dashboard/analyze"
              className="inline-flex items-center gap-2 rounded-xl border border-[#00E5FF]/40 bg-[#00E5FF]/12 px-4 py-2 text-xs font-semibold text-[#00E5FF] hover:bg-[#00E5FF]/20 transition"
            >
              Launch First Verification
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1E2E4A] font-mono uppercase text-[11px] text-[#8994A8]">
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
                  <tr key={item.id} className="hover:bg-[#131E30]/60 transition">
                    <td className="py-3 pr-4 font-mono text-[#00E5FF]">{item.id}</td>
                    <td className="py-3 pr-4 font-medium text-[#F5F7FF] max-w-[220px] truncate">
                      {item.file_name}
                    </td>
                    <td className="py-3 pr-4 font-mono uppercase text-[#8994A8]">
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
                    <td className="py-3 pr-4 text-[#C7D2E5]">
                      {item.model_prediction}
                      {item.confidence_score != null ? ` (${item.confidence_score.toFixed(1)}%)` : ''}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        to={`/dashboard/report/${item.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#243452] bg-[#080D19] px-2.5 py-1 text-[11px] text-[#00E5FF] hover:border-[#00E5FF]/50"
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

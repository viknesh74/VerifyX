import { useState } from 'react';
import {
  Activity,
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Cpu,
  Download,
  FileCode2,
  FileText,
  Film,
  Fingerprint,
  Image as ImageIcon,
  Info,
  Lock,
  Mic,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { AnalysisRecord, ImageModelBreakdown, ModelAgreementInfo } from '../types';
import {
  ImageStatusBadge,
  normalizeImageDetectionStatus,
  SeverityBadge,
  StatusBadge,
} from './StatusBadge';

interface AnalysisReportViewProps {
  record: AnalysisRecord;
  localPreviewUrl?: string | null;
  onSeekVideo?: (seconds: number) => void;
}

export function AnalysisReportView({
  record,
  localPreviewUrl,
  onSeekVideo,
}: AnalysisReportViewProps) {
  const [copiedHash, setCopiedHash] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [showRawMeta, setShowRawMeta] = useState(false);
  const [selectedFrameIdx, setSelectedFrameIdx] = useState(0);

  const handleCopyHash = async () => {
    await navigator.clipboard.writeText(record.sha256_hash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 1800);
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setPdfError(null);
    try {
      await api.downloadPdfReport(record.id);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'PDF download failed');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadBundle = async () => {
    setPdfError(null);
    try {
      await api.downloadEvidenceBundle(record.id);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Evidence bundle export failed');
    }
  };

  const details = record.details || {};
  const creds = record.credentials || {};
  const c2pa = creds.c2pa || {};
  const pdfSig = creds.pdf_signature || {};
  const frames: Array<any> = details.frames || [];
  const selectedFrame = frames[selectedFrameIdx] || frames[0];
  const imageDetStatus =
    record.media_type === 'image'
      ? normalizeImageDetectionStatus(details.detection_status)
      : null;
  const modelBreakdown: ImageModelBreakdown[] = Array.isArray(details.model_breakdown)
    ? details.model_breakdown
    : [];
  const modelAgreement: ModelAgreementInfo | null = details.model_agreement || null;
  const faceScores: Array<any> = Array.isArray(details.face_scores) ? details.face_scores : [];

  const heroBoxStyle = (() => {
    if (imageDetStatus) {
      if (imageDetStatus === 'AUTHENTIC LIKELY') return 'border-[#16A36E]/35 bg-[#16A36E]/6';
      if (imageDetStatus === 'INCONCLUSIVE') return 'border-[#D49B38]/35 bg-[#D49B38]/7';
      return 'border-[#D64545]/35 bg-[#D64545]/7';
    }
    return record.final_status === 'VERIFIED'
      ? 'border-[#16A36E]/35 bg-[#16A36E]/6'
      : record.final_status === 'SUSPICIOUS'
      ? 'border-[#D64545]/35 bg-[#D64545]/7'
      : 'border-[#D49B38]/35 bg-[#D49B38]/7';
  })();

  return (
    <div className="space-y-6">
      {/* Top Verdict & Identity Header */}
      <div className="forensic-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md border border-[#C8A252]/30 bg-[#C8A252]/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#C8A252]">
                {record.id}
              </span>
              <span className="rounded-md border border-[#303C49] bg-[#0B0E11] px-2.5 py-0.5 font-mono text-[11px] uppercase text-[#9AA6B2]">
                {record.media_type}
              </span>
              <span
                className={`rounded-md border px-2.5 py-0.5 font-mono text-[11px] ${
                  record.inference_mode === 'analysis_failed'
                    ? 'border-[#D64545]/40 bg-[#D64545]/12 text-[#D64545]'
                    : 'border-[#00734B]/35 bg-[#00734B]/12 text-[#9EB7FF]'
                }`}
              >
                {record.inference_mode === 'live_model'
                  ? 'LIVE AI INFERENCE'
                  : record.inference_mode === 'analysis_failed'
                  ? 'ANALYSIS FAILED'
                  : record.inference_mode.toUpperCase()}
              </span>
              {record.is_sample_demo && (
                <span className="rounded-md border border-[#D49B38]/40 bg-[#D49B38]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#D49B38]">
                  DEMO SAMPLE
                </span>
              )}
            </div>
            <h2 className="font-display text-2xl font-bold text-[#F2F4F6] break-all">
              {record.file_name}
            </h2>
            <p className="text-xs text-[#9AA6B2] font-mono">
              Analysed {new Date(record.created_at).toLocaleString()} • {record.file_size_bytes.toLocaleString()} bytes •{' '}
              {record.mime_type} • {record.processing_time_ms} ms
              {Array.isArray(details.image_dimensions)
                ? ` • ${details.image_dimensions[0]}×${details.image_dimensions[1]} px`
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {imageDetStatus ? (
              <div className="flex flex-wrap items-center gap-2">
                <ImageStatusBadge status={imageDetStatus} size="lg" />
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-[11px] font-medium ${
                    record.final_status === 'VERIFIED'
                      ? 'border-[#16A36E]/35 bg-[#16A36E]/8 text-[#16A36E]'
                      : record.final_status === 'SUSPICIOUS'
                      ? 'border-[#D64545]/35 bg-[#D64545]/10 text-[#FF8A9B]'
                      : 'border-[#263554] bg-[#0B0E11] text-[#9AA6B2]'
                  }`}
                  title="Cryptographic provenance check (C2PA credentials or SHA-256 reference hash)"
                >
                  PROVENANCE:{' '}
                  {record.final_status === 'UNABLE TO VERIFY'
                    ? 'NO SIGNATURE'
                    : record.final_status}
                </span>
              </div>
            ) : (
              <StatusBadge status={record.final_status} size="lg" />
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="inline-flex items-center gap-2 rounded-md border border-[#109868]/60 bg-[#00734B] px-4 py-2 text-xs font-semibold text-[#F2F4F6] hover:bg-[#008A5B] transition disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                {downloadingPdf ? 'Preparing PDF...' : 'Download PDF Dossier'}
              </button>
              <button
                type="button"
                onClick={handleDownloadBundle}
                title="Download canonical JSON evidence bundle with SHA-256 integrity checksum"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#C8A252]/45 bg-[#C8A252]/10 px-3.5 py-2 text-xs font-semibold text-[#C8A252] hover:bg-[#C8A252]/20 transition"
              >
                <FileCode2 className="h-4 w-4" />
                Export JSON Bundle
              </button>
            </div>
          </div>
        </div>

        {pdfError && (
          <div className="rounded-xl border border-[#D64545]/40 bg-[#D64545]/10 px-4 py-2.5 text-xs text-[#D64545]">
            {pdfError}
          </div>
        )}

        <div className={`rounded-xl border p-4 space-y-1.5 ${heroBoxStyle}`}>
          {imageDetStatus && details.decision_rationale && (
            <p className="text-sm font-medium leading-relaxed text-[#F2F4F6]">
              {details.decision_rationale}
            </p>
          )}
          <p className={`${imageDetStatus && details.decision_rationale ? 'text-xs text-[#9AA6B2]' : 'text-sm text-[#F2F4F6]'} leading-relaxed`}>
            {record.status_reason}
          </p>
        </div>

        {/* SHA-256 Digest Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#303C49] bg-[#0B0E11]/85 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-[#9AA6B2] font-semibold flex items-center gap-1.5">
              <Fingerprint className="h-3.5 w-3.5 text-[#C8A252]" />
              Cryptographic SHA-256 Hash
            </p>
            <p className="font-mono text-xs text-[#F2F4F6] truncate mt-0.5">{record.sha256_hash}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold border ${
                record.hash_match_status === 'matched'
                  ? 'border-[#16A36E]/40 bg-[#16A36E]/10 text-[#16A36E]'
                  : record.hash_match_status === 'mismatch'
                  ? 'border-[#D64545]/40 bg-[#D64545]/10 text-[#D64545]'
                  : 'border-[#303C49] bg-[#12171D] text-[#9AA6B2]'
              }`}
            >
              REF: {record.hash_match_status.replace('_', ' ').toUpperCase()}
            </span>
            <button
              type="button"
              onClick={handleCopyHash}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#303C49] bg-[#12171D] px-3 py-1.5 text-xs text-[#F2F4F6] hover:border-[#C8A252]/40 transition"
            >
              {copiedHash ? <Check className="h-3.5 w-3.5 text-[#16A36E]" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedHash ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      </div>

      {/* Primary Dual Telemetry: AI Model & Provenance Credentials */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="forensic-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-[#F2F4F6] flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[#C8A252]" />
              AI / Forensic Signal Analysis
            </h3>
            <span className="text-xs font-mono text-[#9AA6B2]">
              Classification: {imageDetStatus || details.detection_status || 'EVALUATED'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#9AA6B2]">Classification Verdict</p>
              <p className="font-display text-base font-bold text-[#F2F4F6] mt-1">
                {imageDetStatus || record.model_prediction}
              </p>
            </div>
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#9AA6B2]">Calibrated Confidence</p>
              <p className="font-display text-lg font-bold text-[#C8A252] mt-1">
                {record.confidence_score !== null && record.confidence_score !== undefined
                  ? `${record.confidence_score.toFixed(1)}%`
                  : imageDetStatus === 'ANALYSIS FAILED' || details.detection_status === 'ANALYSIS FAILED'
                  ? 'Analysis Failed'
                  : imageDetStatus === 'INCONCLUSIVE' || details.detection_status === 'INCONCLUSIVE'
                  ? 'Inconclusive'
                  : 'N/A'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#9AA6B2]">Model Pipeline</p>
            <p className="font-mono text-xs text-[#F2F4F6] mt-1 break-words">{record.ai_model_used}</p>
          </div>
          {modelAgreement && (
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-wider text-[#9AA6B2]">Model Agreement</p>
                <span className="font-mono text-[11px] font-semibold text-[#C8A252]">
                  {modelAgreement.label}
                </span>
              </div>
              <p className="text-xs text-[#C7D0DA] leading-relaxed">{modelAgreement.summary}</p>
            </div>
          )}
        </div>

        <div className="forensic-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-[#F2F4F6] flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#00734B]" />
              Content Credentials & Cryptographic Provenance
            </h3>
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3.5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#F2F4F6]">C2PA Content Credentials</p>
                <p className="text-xs text-[#9AA6B2] mt-1">
                  {c2pa.summary || 'No C2PA manifest detected in file.'}
                </p>
              </div>
              <span
                className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-semibold uppercase border ${
                  c2pa.verified
                    ? 'border-[#16A36E]/40 bg-[#16A36E]/10 text-[#16A36E]'
                    : 'border-[#263554] bg-[#12171D] text-[#9AA6B2]'
                }`}
              >
                {c2pa.status || 'not_present'}
              </span>
            </div>

            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3.5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#F2F4F6]">Digital Signature (PDF PKCS#7 / CMS)</p>
                <p className="text-xs text-[#9AA6B2] mt-1">
                  {pdfSig.summary || 'Not applicable for this media type.'}
                </p>
              </div>
              <span
                className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-semibold uppercase border ${
                  pdfSig.verified
                    ? 'border-[#16A36E]/40 bg-[#16A36E]/10 text-[#16A36E]'
                    : pdfSig.tampered_or_invalid
                    ? 'border-[#D64545]/40 bg-[#D64545]/10 text-[#D64545]'
                    : 'border-[#263554] bg-[#12171D] text-[#9AA6B2]'
                }`}
              >
                {pdfSig.status || 'n/a'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Modality-Specific Deep Forensic Visualizations */}
      {record.media_type === 'image' && (
        <div className="forensic-panel rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-lg font-semibold text-[#F2F4F6] flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-[#C8A252]" />
              Visual & Deepfake Forensics Inspection
            </h3>
            <span className="font-mono text-xs text-[#9AA6B2]">
              {Array.isArray(details.image_dimensions)
                ? `${details.image_dimensions[0]}×${details.image_dimensions[1]} px • `
                : ''}
              Faces Detected: {details.faces_detected ?? 0} • High-Freq Ratio: {details.high_freq_energy_ratio ?? 'N/A'}
            </span>
          </div>

          {details.low_resolution_flag && details.low_resolution_explanation && (
            <div className="rounded-xl border border-[#D49B38]/40 bg-[#D49B38]/10 px-4 py-3 text-xs text-[#FFD58A] flex items-start gap-2.5">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#D49B38]" />
              <span>
                <strong>Low-Resolution Advisory:</strong> {details.low_resolution_explanation}
              </span>
            </div>
          )}

          {details.analysis_failed && (
            <div className="rounded-xl border border-[#D64545]/45 bg-[#D64545]/12 px-4 py-3 text-xs text-[#FFB3BF] flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#D64545]" />
              <span>
                <strong>Analysis Failed Notice:</strong> Image decoding or AI inference failed. Per VerifyX forensic policy, this image is never marked as authentic when AI verification fails.
              </span>
            </div>
          )}

          {modelBreakdown.length > 0 && (
            <div className="space-y-3">
              <p className="font-mono text-xs uppercase tracking-wider text-[#9AA6B2]">
                Individual Model Confidence Breakdown
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {modelBreakdown.map((m) => {
                  const pct =
                    m.fake_probability != null
                      ? m.fake_probability
                      : 0;
                  const barColor =
                    m.status === 'failed'
                      ? 'bg-[#D64545]'
                      : pct >= 55
                      ? 'bg-[#D64545]'
                      : pct >= 25
                      ? 'bg-[#D49B38]'
                      : 'bg-[#16A36E]';
                  return (
                    <div
                      key={m.key}
                      className="rounded-xl border border-[#303C49] bg-[#0B0E11]/80 p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-[#F2F4F6] truncate">
                            {m.name}
                          </p>
                          <p className="text-[11px] text-[#9AA6B2]">{m.role}</p>
                        </div>
                        <span
                          className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-semibold border ${
                            m.status === 'failed'
                              ? 'border-[#D64545]/40 bg-[#D64545]/15 text-[#D64545]'
                              : m.verdict.includes('AI') || m.verdict.includes('Deepfake')
                              ? 'border-[#D64545]/40 bg-[#D64545]/15 text-[#D64545]'
                              : m.verdict.includes('Ambiguous') || m.verdict.includes('Borderline')
                              ? 'border-[#D49B38]/40 bg-[#D49B38]/15 text-[#D49B38]'
                              : m.verdict.includes('No Face') || m.verdict.includes('Skipped')
                              ? 'border-[#263554] bg-[#12171D] text-[#9AA6B2]'
                              : 'border-[#16A36E]/40 bg-[#16A36E]/10 text-[#16A36E]'
                          }`}
                        >
                          {m.verdict}
                        </span>
                      </div>

                      {m.fake_probability != null ? (
                        <>
                          <div className="space-y-1">
                            <div className="flex justify-between font-mono text-[11px]">
                              <span className="text-[#9AA6B2]">Synthetic / Fake Score</span>
                              <span className="font-semibold text-[#F2F4F6]">
                                {m.fake_probability.toFixed(1)}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#152036] overflow-hidden">
                              <div
                                className={`h-full rounded-full ${barColor}`}
                                style={{ width: `${Math.min(100, Math.max(2, pct))}%` }}
                              />
                            </div>
                          </div>
                          <div className="flex flex-wrap justify-between gap-2 font-mono text-[10px] text-[#9AA6B2]">
                            <span>
                              Natural: {m.natural_probability != null ? `${m.natural_probability.toFixed(1)}%` : '—'}
                            </span>
                            <span>
                              Model Certainty: {m.confidence_score != null ? `${m.confidence_score.toFixed(1)}%` : '—'}
                            </span>
                          </div>
                          {m.full_image_probability != null && (
                            <p className="font-mono text-[10px] text-[#6E7E9C]">
                              Full Frame: {m.full_image_probability.toFixed(1)}% • Aspect Max: {m.fake_probability.toFixed(1)}%
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="font-mono text-xs text-[#9AA6B2] pt-1">
                          {m.error
                            ? `Execution error: ${m.error}`
                            : m.small_faces_skipped && m.small_faces_skipped > 0
                            ? `${m.small_faces_skipped} face crop(s) below minimum 48px threshold.`
                            : 'No qualifying face >= 48px detected in image.'}
                        </p>
                      )}
                      <p className="font-mono text-[10px] text-[#566582] truncate" title={m.model_id}>
                        {m.model_id}
                      </p>
                    </div>
                  );
                })}
              </div>

              {faceScores.length > 0 && (
                <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3.5 space-y-2">
                  <p className="font-mono text-[11px] uppercase text-[#9AA6B2]">
                    Detected Face Crops Scored by EfficientNet-B4 ({faceScores.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {faceScores.map((fs, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-[#232C36] bg-[#12171D] px-3 py-1.5 font-mono text-[11px] text-[#C7D0DA]"
                      >
                        Face #{idx + 1} ({fs.crop_size?.[0]}×{fs.crop_size?.[1]}px, SSD {(fs.det_conf * 100).toFixed(0)}%) → Fake{' '}
                        <span className={fs.fake_prob >= 0.72 ? 'text-[#D64545] font-semibold' : 'text-[#16A36E] font-semibold'}>
                          {(fs.fake_prob * 100).toFixed(1)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {(localPreviewUrl || details.preview_thumbnail_b64) && (
              <div className="rounded-xl border border-[#303C49] bg-[#0B0E11] p-3 space-y-2">
                <p className="text-xs font-mono text-[#9AA6B2] uppercase">Evidence Viewport</p>
                <div className="relative overflow-hidden rounded-lg bg-[#050811] flex items-center justify-center max-h-80">
                  <img
                    src={localPreviewUrl || details.preview_thumbnail_b64}
                    alt={record.file_name}
                    className="max-h-80 object-contain"
                  />
                </div>
              </div>
            )}

            {details.ela_heatmap_b64 && (
              <div className="rounded-xl border border-[#303C49] bg-[#0B0E11] p-3 space-y-2">
                <p className="text-xs font-mono text-[#C8A252] uppercase">
                  Error Level Analysis (ELA) Recompression Residual
                </p>
                <div className="relative overflow-hidden rounded-lg bg-[#050811] flex items-center justify-center max-h-80">
                  <img
                    src={details.ela_heatmap_b64}
                    alt="ELA Forensic Residual"
                    className="max-h-80 object-contain"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3">
              <p className="text-[11px] text-[#9AA6B2]">AI-Gen ViT (Full / Tiles)</p>
              <p className="font-mono text-sm font-bold text-[#C8A252] mt-1">
                {details.vit_full_prob != null
                  ? `${(details.vit_full_prob * 100).toFixed(1)}% / ${(details.vit_fake_prob * 100).toFixed(1)}%`
                  : details.vit_fake_prob != null
                  ? `${(details.vit_fake_prob * 100).toFixed(1)}%`
                  : 'N/A'}
              </p>
            </div>
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3">
              <p className="text-[11px] text-[#9AA6B2]">AI-Gen Swin (Full / Tiles)</p>
              <p className="font-mono text-sm font-bold text-[#C8A252] mt-1">
                {details.swin_full_prob != null
                  ? `${(details.swin_full_prob * 100).toFixed(1)}% / ${(details.swin_fake_prob * 100).toFixed(1)}%`
                  : details.swin_fake_prob != null
                  ? `${(details.swin_fake_prob * 100).toFixed(1)}%`
                  : 'N/A'}
              </p>
            </div>
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3">
              <p className="text-[11px] text-[#9AA6B2]">Face-Swap CNN</p>
              <p className="font-mono text-sm font-bold text-[#F2F4F6] mt-1">
                {details.face_fake_prob != null
                  ? `${(details.face_fake_prob * 100).toFixed(1)}%`
                  : details.small_faces_skipped > 0
                  ? 'Face <40px'
                  : 'No Face'}
              </p>
            </div>
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3">
              <p className="text-[11px] text-[#9AA6B2]">ELA Mean / Max</p>
              <p className="font-mono text-sm font-bold text-[#F2F4F6] mt-1">
                {details.ela_mean ?? '—'} / {details.ela_max ?? '—'}
              </p>
            </div>
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3">
              <p className="text-[11px] text-[#9AA6B2]">Laplacian Sharpness</p>
              <p className="font-mono text-sm font-bold text-[#F2F4F6] mt-1">
                {details.laplacian_variance ?? '—'}
              </p>
            </div>
          </div>
        </div>
      )}

      {record.media_type === 'video' && (
        <div className="forensic-panel rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-lg font-semibold text-[#F2F4F6] flex items-center gap-2">
              <Film className="h-5 w-5 text-[#C8A252]" />
              Interactive Video Frame Analysis Timeline
            </h3>
            <span className="font-mono text-xs text-[#9AA6B2]">
              Duration: {record.metadata?.duration_seconds ?? '—'}s • Sampled: {details.frames_analyzed ?? 0} frames • Suspicious Frames: {details.suspicious_frame_count ?? 0}
            </span>
          </div>

          <div className="rounded-xl border border-[#D49B38]/35 bg-[#D49B38]/8 px-4 py-3 text-xs text-[#FFD58A] flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#D49B38]" />
            <span>
              <strong>Sampling Disclosure:</strong> VerifyX analyzes representative sampled frames across the video timeline ({details.sampling_note || 'uniform interval sampling'}). Manipulation occurring exclusively between sampled timestamps may not be detected.
            </span>
          </div>

          {frames.length > 0 && (
            <>
              <div className="h-60 w-full rounded-xl border border-[#303C49] bg-[#0B0E11]/80 p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={frames.map((f) => ({
                      label: `${f.timestamp_sec}s`,
                      score: Number((f.combined_score * 100).toFixed(1)),
                      suspicious: f.is_suspicious,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E2B45" />
                    <XAxis dataKey="label" stroke="#9AA6B2" fontSize={11} />
                    <YAxis domain={[0, 100]} stroke="#9AA6B2" fontSize={11} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#12171D',
                        borderColor: '#C8A25244',
                        borderRadius: '10px',
                        color: '#F2F4F6',
                        fontSize: '12px',
                      }}
                    />
                    <ReferenceLine y={55} stroke="#D49B38" strokeDasharray="4 4" />
                    <Bar dataKey="score" name="Deepfake Indicator (%)" radius={[5, 5, 0, 0]}>
                      {frames.map((f, idx) => (
                        <Cell
                          key={idx}
                          fill={f.is_suspicious ? '#D64545' : '#C8A252'}
                          cursor="pointer"
                          onClick={() => {
                            setSelectedFrameIdx(idx);
                            onSeekVideo?.(f.timestamp_sec);
                          }}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {frames.map((f, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSelectedFrameIdx(idx);
                      onSeekVideo?.(f.timestamp_sec);
                    }}
                    className={`rounded-xl border p-2 text-left transition ${
                      selectedFrameIdx === idx
                        ? 'border-[#C8A252] bg-[#C8A252]/10'
                        : f.is_suspicious
                        ? 'border-[#D64545]/45 bg-[#D64545]/8'
                        : 'border-[#303C49] bg-[#0B0E11]'
                    }`}
                  >
                    {f.thumbnail_b64 && (
                      <img
                        src={f.thumbnail_b64}
                        alt={`Frame ${f.frame_index}`}
                        className="w-full h-20 object-cover rounded-lg mb-2"
                      />
                    )}
                    <p className="font-mono text-[11px] font-semibold text-[#F2F4F6]">
                      t={f.timestamp_sec}s
                    </p>
                    <p
                      className={`font-mono text-[11px] ${
                        f.is_suspicious ? 'text-[#D64545]' : 'text-[#16A36E]'
                      }`}
                    >
                      {(f.combined_score * 100).toFixed(1)}% ({f.faces_detected} face)
                    </p>
                  </button>
                ))}
              </div>

              {selectedFrame && (
                <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/80 p-3.5 text-xs font-mono text-[#9AA6B2] flex flex-wrap gap-5">
                  <span>Selected Frame #{selectedFrame.frame_index}</span>
                  <span>Timestamp: {selectedFrame.timestamp_sec}s</span>
                  <span>ViT Frame Score: {(selectedFrame.vit_score * 100).toFixed(1)}%</span>
                  <span>
                    Face CNN Score:{' '}
                    {selectedFrame.face_score != null
                      ? `${(selectedFrame.face_score * 100).toFixed(1)}%`
                      : 'No face'}
                  </span>
                  <span>Faces: {selectedFrame.faces_detected}</span>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {record.media_type === 'audio' && (
        <div className="forensic-panel rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-lg font-semibold text-[#F2F4F6] flex items-center gap-2">
              <Mic className="h-5 w-5 text-[#C8A252]" />
              Acoustic Waveform & Synthetic Speech Timeline
            </h3>
            <span className="font-mono text-xs text-[#9AA6B2]">
              Duration: {details.duration_seconds ?? '—'}s • Sample Rate: {details.original_sample_rate ?? details.sample_rate ?? '—'} Hz
              {details.extracted_from_container ? ` • Source: ${details.source_container || 'Container'} Audio Track` : ''}
            </span>
          </div>

          {details.waveform_points?.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/80 p-4 space-y-2">
                <p className="text-xs font-mono text-[#9AA6B2] uppercase">Normalized Waveform Envelope</p>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={details.waveform_points}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E2B45" />
                      <XAxis dataKey="time_sec" stroke="#9AA6B2" fontSize={10} unit="s" />
                      <YAxis domain={[0, 1]} stroke="#9AA6B2" fontSize={10} />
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
                        dataKey="amplitude"
                        stroke="#C8A252"
                        fill="#C8A25233"
                        name="RMS Envelope"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/80 p-4 space-y-2">
                <p className="text-xs font-mono text-[#9AA6B2] uppercase">
                  Windowed Synthetic Speech Probability (Wav2Vec2)
                </p>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={(details.segments || []).map((s: any) => ({
                        window: `${s.start_sec}-${s.end_sec}s`,
                        fake: Number((s.fake_prob * 100).toFixed(1)),
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E2B45" />
                      <XAxis dataKey="window" stroke="#9AA6B2" fontSize={10} />
                      <YAxis domain={[0, 100]} stroke="#9AA6B2" fontSize={10} unit="%" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#12171D',
                          borderColor: '#C8A25244',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                      />
                      <ReferenceLine y={55} stroke="#D49B38" strokeDasharray="4 4" />
                      <Bar dataKey="fake" name="Synthetic Probability (%)" radius={[4, 4, 0, 0]}>
                        {(details.segments || []).map((s: any, idx: number) => (
                          <Cell key={idx} fill={s.fake_prob >= 0.55 ? '#D64545' : '#16A36E'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3">
              <p className="text-[11px] text-[#9AA6B2]">Spectral Centroid</p>
              <p className="font-mono text-sm font-semibold text-[#F2F4F6] mt-1">
                {details.acoustic_features?.spectral_centroid_hz ?? '—'} Hz
              </p>
            </div>
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3">
              <p className="text-[11px] text-[#9AA6B2]">Zero-Crossing Rate</p>
              <p className="font-mono text-sm font-semibold text-[#F2F4F6] mt-1">
                {details.acoustic_features?.zero_crossing_rate ?? '—'}
              </p>
            </div>
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3">
              <p className="text-[11px] text-[#9AA6B2]">Spectral Flatness</p>
              <p className="font-mono text-sm font-semibold text-[#F2F4F6] mt-1">
                {details.acoustic_features?.spectral_flatness ?? '—'}
              </p>
            </div>
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/75 p-3">
              <p className="text-[11px] text-[#9AA6B2]">RMS Energy</p>
              <p className="font-mono text-sm font-semibold text-[#F2F4F6] mt-1">
                {details.acoustic_features?.rms_energy ?? '—'}
              </p>
            </div>
          </div>
        </div>
      )}

      {record.media_type === 'document' && (
        <div className="forensic-panel rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-lg font-semibold text-[#F2F4F6] flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#C8A252]" />
              Document Structure, OCR & Integrity Analysis
            </h3>
            <span className="font-mono text-xs text-[#9AA6B2]">
              OCR Engine: {details.ocr_engine || 'Unavailable'} • Text Similarity:{' '}
              {details.text_ocr_similarity != null
                ? `${(details.text_ocr_similarity * 100).toFixed(1)}%`
                : 'N/A'}
            </span>
          </div>

          <div className="rounded-xl border border-[#D49B38]/35 bg-[#D49B38]/8 px-4 py-3 text-xs text-[#FFD58A] flex items-start gap-2.5">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#D49B38]" />
            <span>
              OCR text extraction and PDF metadata inspection cannot independently establish document authenticity. Similarly, a PDF without a digital signature is not automatically fraudulent.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/80 p-4 space-y-2">
              <p className="text-xs font-mono text-[#9AA6B2] uppercase">Native Embedded PDF Text Excerpt</p>
              <pre className="max-h-48 overflow-auto whitespace-pre-wrap font-mono text-xs text-[#F2F4F6]">
                {details.native_text_excerpt || '(No native text layer extracted — scanned or image document)'}
              </pre>
            </div>
            <div className="rounded-xl border border-[#303C49] bg-[#0B0E11]/80 p-4 space-y-2">
              <p className="text-xs font-mono text-[#C8A252] uppercase">Tesseract OCR Extracted Text Excerpt</p>
              <pre className="max-h-48 overflow-auto whitespace-pre-wrap font-mono text-xs text-[#F2F4F6]">
                {details.ocr_text_excerpt || '(No OCR text detected or Tesseract unavailable)'}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Forensic Indicators List */}
      <div className="forensic-panel rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#F2F4F6] flex items-center gap-2">
          <Activity className="h-5 w-5 text-[#C8A252]" />
          Forensic Indicators & Supporting Evidence ({record.indicators.length})
        </h3>
        {record.indicators.length === 0 ? (
          <p className="text-sm text-[#9AA6B2]">No forensic indicators recorded.</p>
        ) : (
          <div className="space-y-2.5">
            {record.indicators.map((ind, i) => (
              <div
                key={`${ind.code}-${i}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#303C49] bg-[#0B0E11]/75 px-4 py-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={ind.severity} />
                    <span className="font-mono text-[11px] uppercase text-[#9AA6B2]">
                      {ind.category.replace('_', ' ')}
                    </span>
                    <span className="text-sm font-semibold text-[#F2F4F6]">{ind.title}</span>
                  </div>
                  <p className="text-xs text-[#9AA6B2] leading-relaxed">{ind.detail}</p>
                </div>
                <span className="font-mono text-[11px] text-[#5B6B88] shrink-0">{ind.code}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Technical Explanation, Limitations & Raw Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="forensic-panel rounded-2xl p-5 space-y-3">
          <h3 className="font-display text-base font-semibold text-[#F2F4F6] flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#C8A252]" />
            Technical Assessment Summary
          </h3>
          <p className="text-xs leading-relaxed text-[#C7D0DA]">{record.technical_explanation}</p>

          <div className="pt-2 border-t border-[#232C36]">
            <p className="text-xs font-semibold text-[#D49B38] flex items-center gap-1.5 mb-2">
              <Scale className="h-3.5 w-3.5" />
              Known Model Limitations & Legal Notice
            </p>
            <ul className="space-y-1.5 text-xs text-[#9AA6B2] list-disc pl-4">
              {record.limitations.map((lim, idx) => (
                <li key={idx}>{lim}</li>
              ))}
              <li>
                Automated VerifyX scores are supporting investigative indicators and are not definitive proof for legal proceedings.
              </li>
            </ul>
          </div>
        </div>

        <div className="forensic-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-[#F2F4F6] flex items-center gap-2">
              <FileCode2 className="h-4 w-4 text-[#00734B]" />
              Extracted Metadata Profile
            </h3>
            <button
              type="button"
              onClick={() => setShowRawMeta((s) => !s)}
              className="inline-flex items-center gap-1 text-xs text-[#C8A252] hover:underline"
            >
              {showRawMeta ? 'Compact View' : 'Raw JSON'}
              {showRawMeta ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>

          {showRawMeta ? (
            <pre className="max-h-72 overflow-auto rounded-xl border border-[#303C49] bg-[#0B0E11] p-3 font-mono text-[11px] text-[#C7D0DA]">
              {JSON.stringify(record.metadata, null, 2)}
            </pre>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 max-h-72 overflow-auto pr-1">
              {Object.entries(record.metadata || {})
                .filter(([k, v]) => k !== 'exif_sample' && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0))
                .map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-[#1E2C47] bg-[#0B0E11]/75 px-3 py-2">
                    <p className="font-mono text-[10px] uppercase text-[#9AA6B2]">{k.replace(/_/g, ' ')}</p>
                    <p className="font-mono text-xs text-[#F2F4F6] truncate mt-0.5">
                      {Array.isArray(v) ? v.join(', ') : String(v)}
                    </p>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Integrity Footer Note */}
      <div className="flex items-center gap-2 text-[11px] text-[#9AA6B2] px-1">
        <ShieldCheck className="h-4 w-4 text-[#16A36E] shrink-0" />
        <span>
          Evidence stored in isolated investigator storage with restricted access. Downloadable PDF report generated dynamically from verified database record {record.id}.
        </span>
      </div>
    </div>
  );
}

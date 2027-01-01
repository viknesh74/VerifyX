import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Film } from 'lucide-react';
import { AnalysisReportView } from '../components/AnalysisReportView';
import { ForensicDropzone } from '../components/ForensicDropzone';
import { VIDEO_ACCEPT, VIDEO_FORMAT_LABELS } from '../constants/mediaFormats';
import { api } from '../services/api';
import type { AnalysisRecord } from '../types';

export function VideoAnalysisPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewUnsupported, setPreviewUnsupported] = useState(false);
  const [referenceSha, setReferenceSha] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisRecord | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setPreviewUnsupported(false);
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setAnalyzing(true);
    setError(null);
    try {
      const res = await api.analyzeMedia('video', selectedFile, referenceSha);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSeek = (seconds: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = seconds;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#C8A252]">
          <Film className="h-3.5 w-3.5" />
          Video Deepfake Module
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F4F6] mt-1">
          Video Frame Extraction & Deepfake Timeline Analysis
        </h1>
        <p className="text-sm text-[#9AA6B2] mt-1">
          Extracts evenly sampled frames across VLC-compatible containers (MP4, MKV, MOV, AVI, WEBM, FLV, WMV, TS, MPG, 3GP, M4V) via OpenCV/FFmpeg, detects faces with ResNet-10 SSD, and scores per-frame manipulation.
        </p>
      </div>

      <ForensicDropzone
        title="Upload Video Evidence"
        subtitle="Samples representative frames across VLC & standard video containers to detect manipulation artifacts."
        accept={VIDEO_ACCEPT}
        supportedFormats={VIDEO_FORMAT_LABELS}
        selectedFile={selectedFile}
        onSelectFile={(f) => {
          setSelectedFile(f);
          setResult(null);
          setError(null);
        }}
        referenceSha256={referenceSha}
        onReferenceSha256Change={setReferenceSha}
        analyzing={analyzing}
        onStartAnalysis={handleAnalyze}
      />

      {previewUrl && (
        <div className="forensic-panel rounded-2xl p-5 space-y-3">
          <p className="font-mono text-xs uppercase text-[#9AA6B2]">
            Evidence Video Player (click any timeline frame below to seek)
          </p>
          {previewUnsupported ? (
            <div className="rounded-xl border border-[#D49B38]/30 bg-[#D49B38]/8 px-4 py-3 text-xs text-[#FFD58A]">
              Browser video preview does not natively decode this VLC container/codec, but VerifyX server-side OpenCV and FFmpeg extraction will still analyse its frames cleanly.
            </div>
          ) : (
            <video
              ref={videoRef}
              src={previewUrl}
              controls
              onError={() => setPreviewUnsupported(true)}
              className="w-full max-h-96 rounded-xl bg-black border border-[#303C49]"
            />
          )}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#D64545]/45 bg-[#D64545]/10 px-4 py-3 text-sm text-[#D64545] flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {result && <AnalysisReportView record={result} onSeekVideo={handleSeek} />}
    </div>
  );
}

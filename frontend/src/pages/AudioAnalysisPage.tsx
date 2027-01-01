import { useEffect, useState } from 'react';
import { AlertCircle, Info, Mic } from 'lucide-react';
import { AnalysisReportView } from '../components/AnalysisReportView';
import { ForensicDropzone } from '../components/ForensicDropzone';
import { api } from '../services/api';
import type { AnalysisRecord } from '../types';

export function AudioAnalysisPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [referenceSha, setReferenceSha] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisRecord | null>(null);

  useEffect(() => {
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
      const res = await api.analyzeMedia('audio', selectedFile, referenceSha);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Audio analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#00E5FF]">
          <Mic className="h-3.5 w-3.5" />
          Audio Forensics Module
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FF] mt-1">
          Synthetic Speech & Voice Clone Detection
        </h1>
        <p className="text-sm text-[#8994A8] mt-1">
          Analyses WAV, MP3, M4A, MP4 (audio track), AAC, OGG, FLAC, and WEBM files using FFmpeg stream demuxing, Librosa acoustic extraction, and a pretrained Wav2Vec2 synthetic-speech classifier across sliding temporal windows.
        </p>
      </div>

      <ForensicDropzone
        title="Upload Audio Evidence"
        subtitle="Dedicated synthetic speech classification (demuxes audio tracks from MP4/M4A/WEBM containers automatically)."
        accept=".wav,.mp3,.m4a,.mp4,.aac,.ogg,.flac,.webm"
        supportedFormats={['WAV', 'MP3', 'M4A', 'MP4', 'AAC', 'OGG', 'FLAC', 'WEBM']}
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-xs uppercase text-[#8994A8]">Audio Playback Monitor</p>
            {selectedFile && (selectedFile.name.toLowerCase().endsWith('.mp4') || selectedFile.name.toLowerCase().endsWith('.webm')) && (
              <span className="rounded-md border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#00E5FF]">
                Audio Track Extraction Mode
              </span>
            )}
          </div>
          {selectedFile && (selectedFile.name.toLowerCase().endsWith('.mp4') || selectedFile.name.toLowerCase().endsWith('.webm')) && (
            <div className="rounded-lg border border-[#00E5FF]/25 bg-[#00E5FF]/8 px-3.5 py-2.5 text-xs text-[#BCEEFF] flex items-start gap-2">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#00E5FF]" />
              <span>
                Media container detected: VerifyX will extract and analyse the audio track for synthetic speech. Visual frames are ignored here — use Video Detection if you need visual deepfake frame analysis.
              </span>
            </div>
          )}
          <audio src={previewUrl} controls className="w-full" />
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#FF4D67]/45 bg-[#FF4D67]/10 px-4 py-3 text-sm text-[#FF4D67] flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {result && <AnalysisReportView record={result} />}
    </div>
  );
}

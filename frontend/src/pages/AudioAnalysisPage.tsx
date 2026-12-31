import { useEffect, useState } from 'react';
import { AlertCircle, Mic } from 'lucide-react';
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
          Analyses WAV and MP3 audio using Librosa acoustic extraction and a pretrained Wav2Vec2 synthetic-speech classifier across sliding temporal windows.
        </p>
      </div>

      <ForensicDropzone
        title="Upload Audio Evidence"
        subtitle="Dedicated synthetic speech classification (not speech-to-text ASR)."
        accept=".wav,.mp3"
        supportedFormats={['WAV', 'MP3']}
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
          <p className="font-mono text-xs uppercase text-[#8994A8]">Audio Playback Monitor</p>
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

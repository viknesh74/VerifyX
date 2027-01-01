import { useState } from 'react';
import { AlertCircle, FileText, Film, Image as ImageIcon, Mic, Sparkles } from 'lucide-react';
import { AnalysisReportView } from '../components/AnalysisReportView';
import { ForensicDropzone } from '../components/ForensicDropzone';
import {
  AUDIO_ACCEPT,
  hasAudioOnlyExtension,
  hasVideoContainerExtension,
  VIDEO_ACCEPT,
} from '../constants/mediaFormats';
import { api } from '../services/api';
import type { AnalysisRecord, MediaType } from '../types';

function detectMediaTypeFromFile(file: File): MediaType | null {
  const name = file.name.toLowerCase();
  if (name.endsWith('.jpg') || name.endsWith('.jpeg') || name.endsWith('.png') || name.endsWith('.webp')) {
    return 'image';
  }
  if (hasAudioOnlyExtension(name)) {
    return 'audio';
  }
  if (hasVideoContainerExtension(name)) {
    return 'video';
  }
  if (name.endsWith('.pdf')) {
    return 'document';
  }
  return null;
}

export function NewAnalysisPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [detectedType, setDetectedType] = useState<MediaType>('image');
  const [referenceSha, setReferenceSha] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisRecord | null>(null);

  const handleSelect = (file: File | null) => {
    setSelectedFile(file);
    setError(null);
    setResult(null);
    if (file) {
      const inferred = detectMediaTypeFromFile(file);
      if (inferred) setDetectedType(inferred);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setAnalyzing(true);
    setError(null);
    try {
      const res = await api.analyzeMedia(detectedType, selectedFile, referenceSha);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#C8A252]">
          <Sparkles className="h-3.5 w-3.5" />
          Central AI Analysis Router
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F4F6] mt-1">
          New Evidence Verification
        </h1>
        <p className="text-sm text-[#9AA6B2] mt-1">
          Automatically identifies file modality and routes evidence to the appropriate AI, forensic, and cryptographic verification engine.
        </p>
      </div>

      {/* Modality Target Selector (auto-selected on file drop, manual override for JPG/PNG document verification) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { key: 'image' as MediaType, label: 'Image Detection', icon: ImageIcon, desc: 'JPG, JPEG, PNG, WEBP' },
          { key: 'video' as MediaType, label: 'Video Detection', icon: Film, desc: 'MP4, MKV, MOV, AVI, FLV, WMV, TS, MPG' },
          { key: 'audio' as MediaType, label: 'Audio Detection', icon: Mic, desc: 'WAV, MP3, M4A, OPUS, WMA, OGG, FLAC, VLC' },
          { key: 'document' as MediaType, label: 'Document Verify', icon: FileText, desc: 'PDF, JPG, PNG' },
        ].map((m) => {
          const Icon = m.icon;
          const active = detectedType === m.key;
          return (
            <button
              key={m.key}
              type="button"
              disabled={analyzing}
              onClick={() => setDetectedType(m.key)}
              className={`rounded-xl border p-3.5 text-left transition ${
                active
                  ? 'border-[#C8A252]/60 bg-[#C8A252]/10 shadow-panel-sm'
                  : 'border-[#2A3440] bg-[#12171D] hover:border-[#C8A252]/30'
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 ${active ? 'text-[#C8A252]' : 'text-[#9AA6B2]'}`} />
                <span className="text-xs font-semibold text-[#F2F4F6]">{m.label}</span>
              </div>
              <p className="font-mono text-[10px] text-[#9AA6B2] mt-1">{m.desc}</p>
            </button>
          );
        })}
      </div>

      <ForensicDropzone
        title="Unified Forensic Intake"
        subtitle={`Target Engine: ${detectedType.toUpperCase()} Verification Pipeline`}
        accept={Array.from(new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf', ...VIDEO_ACCEPT.split(','), ...AUDIO_ACCEPT.split(',')])).join(',')}
        supportedFormats={['JPG/PNG/WEBP', 'MP4/MKV/AVI/MOV/FLV/WMV/TS/MPG', 'WAV/MP3/M4A/OPUS/WMA/OGG/FLAC', 'PDF']}
        selectedFile={selectedFile}
        onSelectFile={handleSelect}
        referenceSha256={referenceSha}
        onReferenceSha256Change={setReferenceSha}
        analyzing={analyzing}
        onStartAnalysis={handleAnalyze}
      />

      {error && (
        <div className="rounded-xl border border-[#D64545]/45 bg-[#D64545]/10 px-4 py-3 text-sm text-[#D64545] flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {result && <AnalysisReportView record={result} />}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { AlertCircle, Image as ImageIcon } from 'lucide-react';
import { AnalysisReportView } from '../components/AnalysisReportView';
import { ForensicDropzone } from '../components/ForensicDropzone';
import { api } from '../services/api';
import type { AnalysisRecord } from '../types';

export function ImageAnalysisPage() {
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
      const res = await api.analyzeMedia('image', selectedFile, referenceSha);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#C8A252]">
          <ImageIcon className="h-3.5 w-3.5" />
          Image Forensics Module
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F4F6] mt-1">
          Image AI-Generation & Face Deepfake Detection
        </h1>
        <p className="text-sm text-[#9AA6B2] mt-1">
          Evaluates images using a dual-model AI-generation ensemble (CommunityForensics ViT + SMOGY Swin with aspect-preserving tiling), separate EfficientNet-B4 face-swap CNN on OpenCV face crops, Error Level Analysis (ELA), EXIF/XMP tags, C2PA, and SHA-256 integrity.
        </p>
      </div>

      <ForensicDropzone
        title="Upload Image Evidence"
        subtitle="Detects synthetic AI generation, face swaps, recompression anomalies, and provenance credentials."
        accept=".jpg,.jpeg,.png,.webp"
        supportedFormats={['JPG', 'JPEG', 'PNG', 'WEBP']}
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

      {previewUrl && !result && (
        <div className="forensic-panel rounded-2xl p-5 space-y-3">
          <p className="font-mono text-xs uppercase text-[#9AA6B2]">Image Intake Preview</p>
          <div className="rounded-xl bg-[#050811] border border-[#303C49] p-3 flex justify-center max-h-96 overflow-hidden">
            <img src={previewUrl} alt="Upload preview" className="max-h-88 object-contain rounded" />
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#D64545]/45 bg-[#D64545]/10 px-4 py-3 text-sm text-[#D64545] flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {result && <AnalysisReportView record={result} localPreviewUrl={previewUrl} />}
    </div>
  );
}

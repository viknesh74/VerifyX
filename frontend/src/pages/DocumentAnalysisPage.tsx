import { useEffect, useState } from 'react';
import { AlertCircle, FileText } from 'lucide-react';
import { AnalysisReportView } from '../components/AnalysisReportView';
import { ForensicDropzone } from '../components/ForensicDropzone';
import { api } from '../services/api';
import type { AnalysisRecord } from '../types';

export function DocumentAnalysisPage() {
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
      const res = await api.analyzeMedia('document', selectedFile, referenceSha);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Document verification failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const isPdf = selectedFile?.name.toLowerCase().endsWith('.pdf');

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#C8A252]">
          <FileText className="h-3.5 w-3.5" />
          Document Authenticity Module
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F4F6] mt-1">
          Document Structure, OCR & Signature Verification
        </h1>
        <p className="text-sm text-[#9AA6B2] mt-1">
          Inspects PDF metadata, revision count, embedded JavaScript, Tesseract OCR vs native text consistency, PKCS#7 digital signatures, C2PA credentials, and SHA-256 integrity.
        </p>
      </div>

      <ForensicDropzone
        title="Upload Document Evidence"
        subtitle="Supports native/scanned PDFs and photographed document scans (JPG/PNG)."
        accept=".pdf,.jpg,.jpeg,.png"
        supportedFormats={['PDF', 'JPG', 'PNG']}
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

      {previewUrl && !isPdf && !result && (
        <div className="forensic-panel rounded-2xl p-5 space-y-3">
          <p className="font-mono text-xs uppercase text-[#9AA6B2]">Document Image Preview</p>
          <div className="rounded-xl bg-[#050811] border border-[#303C49] p-3 flex justify-center max-h-96 overflow-hidden">
            <img src={previewUrl} alt="Document preview" className="max-h-88 object-contain rounded" />
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#D64545]/45 bg-[#D64545]/10 px-4 py-3 text-sm text-[#D64545] flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {result && <AnalysisReportView record={result} localPreviewUrl={!isPdf ? previewUrl : null} />}
    </div>
  );
}

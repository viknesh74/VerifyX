import React, { useRef, useState } from 'react';
import { AlertCircle, FileCheck2, Hash, ScanLine, Shield, UploadCloud, X } from 'lucide-react';

interface ForensicDropzoneProps {
  title: string;
  subtitle: string;
  accept: string;
  supportedFormats: string[];
  selectedFile: File | null;
  onSelectFile: (file: File | null) => void;
  referenceSha256: string;
  onReferenceSha256Change: (val: string) => void;
  analyzing: boolean;
  onStartAnalysis: () => void;
  maxSizeMb?: number;
}

export function ForensicDropzone({
  title,
  subtitle,
  accept,
  supportedFormats,
  selectedFile,
  onSelectFile,
  referenceSha256,
  onReferenceSha256Change,
  analyzing,
  onStartAnalysis,
  maxSizeMb = 50,
}: ForensicDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const allowedExts = accept
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter((item) => item.startsWith('.'));
    const dotIdx = file.name.lastIndexOf('.');
    const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : '';

    if (allowedExts.length > 0 && (!ext || !allowedExts.includes(ext))) {
      setValidationError(
        `Unsupported file extension '${ext || 'unknown'}'. Allowed formats: ${supportedFormats.join(', ')}.`
      );
      onSelectFile(null);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    if (file.size > maxSizeMb * 1024 * 1024) {
      setValidationError(
        `File size (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the ${maxSizeMb} MB limit.`
      );
      onSelectFile(null);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    setValidationError(null);
    onSelectFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div className="forensic-panel rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F5F7FF]">{title}</h2>
          <p className="text-sm text-[#8994A8] mt-1">{subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {supportedFormats.map((fmt) => (
            <span
              key={fmt}
              className="rounded-md border border-[#00E5FF]/20 bg-[#080D19]/70 px-2.5 py-1 font-mono text-[11px] font-medium text-[#00E5FF]"
            >
              {fmt}
            </span>
          ))}
        </div>
      </div>

      {/* Drop Area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        onClick={() => !analyzing && inputRef.current?.click()}
        className={`relative overflow-hidden rounded-xl border-2 border-dashed p-8 text-center transition cursor-pointer ${
          dragActive
            ? 'border-[#00E5FF] bg-[#00E5FF]/8 shadow-glow'
            : selectedFile
            ? 'border-[#23D5A0]/45 bg-[#080D19]/70'
            : 'border-[#243452] bg-[#080D19]/55 hover:border-[#00E5FF]/45 hover:bg-[#0D1526]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
          disabled={analyzing}
        />

        {analyzing && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#080D19]/60 backdrop-blur-[1px]">
            <div className="h-1 w-full bg-gradient-to-r from-transparent via-[#00E5FF] to-transparent shadow-[0_0_18px_#00E5FF] animate-scan-beam" />
          </div>
        )}

        {!selectedFile ? (
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#00E5FF]/30 bg-[#101827] text-[#00E5FF]">
              <UploadCloud className="h-7 w-7" />
            </div>
            <div>
              <p className="text-sm font-medium text-[#F5F7FF]">
                Drop evidence file here or <span className="text-[#00E5FF]">browse workstation</span>
              </p>
              <p className="text-xs text-[#8994A8] mt-1">
                Isolated forensic intake • Magic-byte validated • Max {maxSizeMb} MB
              </p>
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#23D5A0]/40 bg-[#23D5A0]/10 text-[#23D5A0]">
                <FileCheck2 className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium text-[#F5F7FF] text-sm">{selectedFile.name}</p>
                <p className="font-mono text-xs text-[#8994A8] mt-0.5">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB ({selectedFile.size.toLocaleString()} bytes) •{' '}
                  {selectedFile.type || 'Detected by header'}
                </p>
              </div>
            </div>
            {!analyzing && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setValidationError(null);
                  onSelectFile(null);
                  if (inputRef.current) inputRef.current.value = '';
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#263554] bg-[#101827] px-3 py-1.5 text-xs text-[#8994A8] hover:text-[#FF4D67] hover:border-[#FF4D67]/40 transition"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
        )}
      </div>

      {validationError && (
        <div className="rounded-xl border border-[#FF4D67]/45 bg-[#FF4D67]/10 px-4 py-3 text-sm text-[#FF4D67] flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Optional Reference Hash */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-end">
        <div className="lg:col-span-2">
          <label className="flex items-center gap-1.5 text-xs font-medium text-[#8994A8] mb-1.5">
            <Hash className="h-3.5 w-3.5 text-[#00E5FF]" />
            Optional Trusted Reference SHA-256 Digest (for Integrity Verification)
          </label>
          <input
            type="text"
            value={referenceSha256}
            onChange={(e) => onReferenceSha256Change(e.target.value)}
            placeholder="64-character hex digest (e.g. e3b0c44298fc1c149afbf4c8996fb924...)"
            disabled={analyzing}
            className="w-full rounded-xl border border-[#22314F] bg-[#080D19] px-3.5 py-2.5 font-mono text-xs text-[#F5F7FF] placeholder:text-[#526079] focus:border-[#00E5FF]/60 focus:outline-none"
          />
        </div>

        <button
          type="button"
          disabled={!selectedFile || analyzing}
          onClick={onStartAnalysis}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#3867FF] px-5 py-2.5 text-sm font-semibold text-[#080D19] shadow-glow-sm transition hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {analyzing ? (
            <>
              <ScanLine className="h-4 w-4 animate-pulse" />
              <span>Running Forensic Pipeline...</span>
            </>
          ) : (
            <>
              <Shield className="h-4 w-4" />
              <span>Execute Verification</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

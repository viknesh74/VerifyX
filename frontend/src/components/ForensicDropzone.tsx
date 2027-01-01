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
          <h2 className="font-display text-xl font-semibold text-[#F2F4F6]">{title}</h2>
          <p className="text-sm text-[#9AA6B2] mt-1">{subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {supportedFormats.map((fmt) => (
            <span
              key={fmt}
              className="rounded-md border border-[#C8A252]/20 bg-[#0B0E11]/70 px-2.5 py-1 font-mono text-[11px] font-medium text-[#C8A252]"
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
            ? 'border-[#C8A252] bg-[#C8A252]/8 shadow-panel'
            : selectedFile
            ? 'border-[#16A36E]/45 bg-[#0B0E11]/70'
            : 'border-[#303C49] bg-[#0B0E11]/55 hover:border-[#C8A252]/45 hover:bg-[#0D1526]'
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
          <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0B0E11]/60 backdrop-blur-[1px]">
            <div className="h-1 w-full bg-gradient-to-r from-transparent via-[#C8A252] to-transparent shadow-[0_0_18px_#C8A252] animate-scan-beam" />
          </div>
        )}

        {!selectedFile ? (
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#C8A252]/30 bg-[#12171D] text-[#C8A252]">
              <UploadCloud className="h-7 w-7" />
            </div>
            <div>
              <p className="text-sm font-medium text-[#F2F4F6]">
                Drop evidence file here or <span className="text-[#C8A252]">browse workstation</span>
              </p>
              <p className="text-xs text-[#9AA6B2] mt-1">
                Isolated forensic intake • Magic-byte validated • Max {maxSizeMb} MB
              </p>
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#16A36E]/40 bg-[#16A36E]/10 text-[#16A36E]">
                <FileCheck2 className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium text-[#F2F4F6] text-sm">{selectedFile.name}</p>
                <p className="font-mono text-xs text-[#9AA6B2] mt-0.5">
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
                className="inline-flex items-center gap-1 rounded-lg border border-[#263554] bg-[#12171D] px-3 py-1.5 text-xs text-[#9AA6B2] hover:text-[#D64545] hover:border-[#D64545]/40 transition"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
        )}
      </div>

      {validationError && (
        <div className="rounded-xl border border-[#D64545]/45 bg-[#D64545]/10 px-4 py-3 text-sm text-[#D64545] flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Optional Reference Hash */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-end">
        <div className="lg:col-span-2">
          <label className="flex items-center gap-1.5 text-xs font-medium text-[#9AA6B2] mb-1.5">
            <Hash className="h-3.5 w-3.5 text-[#C8A252]" />
            Optional Trusted Reference SHA-256 Digest (for Integrity Verification)
          </label>
          <input
            type="text"
            value={referenceSha256}
            onChange={(e) => onReferenceSha256Change(e.target.value)}
            placeholder="64-character hex digest (e.g. e3b0c44298fc1c149afbf4c8996fb924...)"
            disabled={analyzing}
            className="w-full rounded-xl border border-[#303C49] bg-[#0B0E11] px-3.5 py-2.5 font-mono text-xs text-[#F2F4F6] placeholder:text-[#526079] focus:border-[#C8A252]/60 focus:outline-none"
          />
        </div>

        <button
          type="button"
          disabled={!selectedFile || analyzing}
          onClick={onStartAnalysis}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#00734B] px-5 py-2.5 text-sm font-semibold text-[#F2F4F6] shadow-panel-sm transition hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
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

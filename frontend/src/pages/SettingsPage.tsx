import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Fingerprint,
  Lock,
  Moon,
  Settings as SettingsIcon,
  Shield,
  Sun,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { api } from '../services/api';
import type { HealthStatus } from '../types';

export function SettingsPage() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [health, setHealth] = useState<HealthStatus | null>(null);

  // Client-side offline SHA-256 verifier
  const [hashFileName, setHashFileName] = useState<string | null>(null);
  const [computedHash, setComputedHash] = useState<string>('');
  const [expectedHash, setExpectedHash] = useState<string>('');
  const [hashing, setHashing] = useState(false);

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null));
  }, []);

  const handleComputeHash = async (file: File | undefined) => {
    if (!file) return;
    setHashing(true);
    setHashFileName(file.name);
    setComputedHash('');
    try {
      const buf = await file.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buf);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      setComputedHash(hex);
    } finally {
      setHashing(false);
    }
  };

  const normalizedExpected = expectedHash.trim().toLowerCase();
  const hashMatch =
    computedHash && normalizedExpected
      ? computedHash === normalizedExpected
      : null;

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#C8A252]">
          <SettingsIcon className="h-3.5 w-3.5" />
          System Configuration &amp; Model Readiness
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F4F6] mt-1">
          Settings, Theme &amp; Engine Diagnostics
        </h1>
      </div>

      {/* Appearance / Interface Theme */}
      <div className="forensic-panel rounded-lg p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F2F4F6]">
              Interface Theme
            </h2>
            <p className="text-xs text-[#9AA6B2] mt-0.5">
              Choose between Dark Command Mode for low-light SOC rooms and Official Light Mode for daylight office review and printing.
            </p>
          </div>
          <div className="inline-flex rounded-md border border-[#303C49] bg-[#0B0E11] p-1 gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`inline-flex items-center gap-1.5 rounded px-3.5 py-2 text-xs font-semibold transition ${
                theme === 'dark'
                  ? 'bg-[#00734B] text-[#F2F4F6]'
                  : 'text-[#9AA6B2] hover:text-[#F2F4F6]'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Dark Command
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`inline-flex items-center gap-1.5 rounded px-3.5 py-2 text-xs font-semibold transition ${
                theme === 'light'
                  ? 'bg-[#00734B] text-[#F2F4F6]'
                  : 'text-[#9AA6B2] hover:text-[#F2F4F6]'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Official Light
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Investigator Profile */}
        <div className="forensic-panel rounded-lg p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F2F4F6] flex items-center gap-2">
            <Shield className="h-5 w-5 text-[#C8A252]" />
            Investigator Session Profile
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded border border-[#303C49] bg-[#0B0E11] p-3">
              <p className="text-[#9AA6B2]">Full Name</p>
              <p className="font-semibold text-[#F2F4F6] mt-1">{user?.full_name}</p>
            </div>
            <div className="rounded border border-[#303C49] bg-[#0B0E11] p-3">
              <p className="text-[#9AA6B2]">Username</p>
              <p className="font-mono text-[#C8A252] mt-1">@{user?.username}</p>
            </div>
            <div className="rounded border border-[#303C49] bg-[#0B0E11] p-3">
              <p className="text-[#9AA6B2]">Department</p>
              <p className="font-semibold text-[#F2F4F6] mt-1">{user?.organization}</p>
            </div>
            <div className="rounded border border-[#303C49] bg-[#0B0E11] p-3">
              <p className="text-[#9AA6B2]">Role</p>
              <p className="font-semibold text-[#F2F4F6] mt-1">{user?.role}</p>
            </div>
          </div>

          <div className="rounded border border-[#303C49] bg-[#0B0E11] p-3.5 flex items-center gap-3 text-xs text-[#9AA6B2]">
            <Lock className="h-4 w-4 text-[#16A36E] shrink-0" />
            <span>
              Passwords hashed with bcrypt (cost 12). Uploaded evidence is isolated per investigator ID and never exposed publicly.
            </span>
          </div>

          <button
            type="button"
            onClick={logout}
            className="rounded-md border border-[#D64545]/45 bg-[#D64545]/10 px-4 py-2 text-xs font-semibold text-[#D64545] hover:bg-[#D64545]/20 transition"
          >
            Terminate Current Session
          </button>
        </div>

        {/* Live AI Engine & Tools Status */}
        <div className="forensic-panel rounded-lg p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F2F4F6] flex items-center gap-2">
            <Cpu className="h-5 w-5 text-[#C8A252]" />
            Loaded Pretrained Models &amp; Forensic Tools
          </h2>

          {!health ? (
            <p className="text-xs text-[#9AA6B2]">Checking backend diagnostics...</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(health.models || {}).map(([key, info]: [string, any]) => (
                <div
                  key={key}
                  className="rounded border border-[#303C49] bg-[#0B0E11] p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-[#F2F4F6] truncate">
                      {info.model_id || key}
                    </p>
                    <p className="text-[11px] text-[#9AA6B2] mt-0.5">
                      {info.description || key}
                      {info.error ? ` — ${info.error}` : ''}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-semibold border ${
                      info.loaded
                        ? 'border-[#16A36E]/45 bg-[#00734B]/16 text-[#4CD4A0]'
                        : 'border-[#C8A252]/45 bg-[#C8A252]/12 text-[#E0C17A]'
                    }`}
                  >
                    {info.loaded ? 'LOADED' : 'LOADING'}
                  </span>
                </div>
              ))}

              <div className="pt-2 border-t border-[#232C36]">
                <p className="text-xs font-semibold text-[#F2F4F6] flex items-center gap-1.5 mb-2">
                  <Wrench className="h-3.5 w-3.5 text-[#C8A252]" />
                  Forensic Toolchain Status
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(health.tools || {}).map(([tool, status]) => (
                    <div
                      key={tool}
                      className="rounded border border-[#232C36] bg-[#0B0E11] px-3 py-2 flex items-center justify-between text-[11px]"
                    >
                      <span className="font-mono text-[#9AA6B2]">{tool}</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[#4CD4A0]">
                        <CheckCircle2 className="h-3 w-3" />
                        {String(status)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Offline Client-Side SHA-256 Quick Verifier */}
      <div className="forensic-panel rounded-lg p-6 space-y-4">
        <div className="border-b border-[#232C36] pb-3">
          <h2 className="font-display text-base font-semibold text-[#F2F4F6] flex items-center gap-2">
            <Fingerprint className="h-4 w-4 text-[#C8A252]" />
            Offline SHA-256 Integrity Verifier (Zero-Upload)
          </h2>
          <p className="text-xs text-[#9AA6B2] mt-0.5">
            Compute and compare SHA-256 digests locally inside your browser using the Web Crypto API without uploading classified files to the server.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#9AA6B2]">
              Select Local Evidence File
            </label>
            <input
              type="file"
              onChange={(e) => handleComputeHash(e.target.files?.[0])}
              className="w-full rounded-md border border-[#303C49] bg-[#0B0E11] px-3 py-2 text-xs text-[#F2F4F6] file:mr-3 file:rounded file:border-0 file:bg-[#00734B] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
            />
            {hashing && <p className="text-xs font-mono text-[#C8A252]">Computing SHA-256 digest...</p>}
            {computedHash && (
              <div className="rounded border border-[#232C36] bg-[#0B0E11] p-2.5">
                <p className="text-[10px] font-mono uppercase text-[#6B7785]">
                  Computed Digest {hashFileName ? `(${hashFileName})` : ''}
                </p>
                <p className="font-mono text-[11px] text-[#F2F4F6] break-all mt-0.5">
                  {computedHash}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#9AA6B2]">
              Reference SHA-256 Digest (Optional Comparison)
            </label>
            <input
              type="text"
              value={expectedHash}
              onChange={(e) => setExpectedHash(e.target.value)}
              placeholder="Paste trusted 64-character hex SHA-256 hash..."
              className="w-full rounded-md border border-[#303C49] bg-[#0B0E11] px-3 py-2 text-xs font-mono text-[#F2F4F6] focus:border-[#C8A252]/70 focus:outline-none"
            />
            {hashMatch === true && (
              <div className="rounded border border-[#16A36E]/45 bg-[#00734B]/16 px-3 py-2 text-xs text-[#4CD4A0] flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Exact SHA-256 match confirmed — file integrity intact.
              </div>
            )}
            {hashMatch === false && (
              <div className="rounded border border-[#D64545]/45 bg-[#D64545]/12 px-3 py-2 text-xs text-[#F08080] flex items-center gap-2">
                <XCircle className="h-4 w-4 shrink-0" />
                Hash mismatch detected — file differs from reference digest.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

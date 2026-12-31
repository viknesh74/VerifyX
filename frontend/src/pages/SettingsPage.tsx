import { useEffect, useState } from 'react';
import { CheckCircle2, Cpu, Lock, Settings as SettingsIcon, Shield, Wrench } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/api';
import type { HealthStatus } from '../types';

export function SettingsPage() {
  const { user, logout } = useAuth();
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#00E5FF]">
          <SettingsIcon className="h-3.5 w-3.5" />
          System Configuration & Model Readiness
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FF] mt-1">
          Settings & Engine Diagnostics
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Investigator Profile */}
        <div className="forensic-panel rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F5F7FF] flex items-center gap-2">
            <Shield className="h-5 w-5 text-[#00E5FF]" />
            Investigator Session Profile
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-[#22314F] bg-[#080D19]/75 p-3">
              <p className="text-[#8994A8]">Full Name</p>
              <p className="font-semibold text-[#F5F7FF] mt-1">{user?.full_name}</p>
            </div>
            <div className="rounded-xl border border-[#22314F] bg-[#080D19]/75 p-3">
              <p className="text-[#8994A8]">Username</p>
              <p className="font-mono text-[#00E5FF] mt-1">@{user?.username}</p>
            </div>
            <div className="rounded-xl border border-[#22314F] bg-[#080D19]/75 p-3">
              <p className="text-[#8994A8]">Organization</p>
              <p className="font-semibold text-[#F5F7FF] mt-1">{user?.organization}</p>
            </div>
            <div className="rounded-xl border border-[#22314F] bg-[#080D19]/75 p-3">
              <p className="text-[#8994A8]">Role</p>
              <p className="font-semibold text-[#F5F7FF] mt-1">{user?.role}</p>
            </div>
          </div>

          <div className="rounded-xl border border-[#22314F] bg-[#080D19]/75 p-3.5 flex items-center gap-3 text-xs text-[#8994A8]">
            <Lock className="h-4 w-4 text-[#23D5A0] shrink-0" />
            <span>
              Passwords hashed with bcrypt (cost 12). Uploaded evidence is isolated per investigator ID and never exposed publicly.
            </span>
          </div>

          <button
            type="button"
            onClick={logout}
            className="rounded-xl border border-[#FF4D67]/40 bg-[#FF4D67]/10 px-4 py-2 text-xs font-semibold text-[#FF4D67] hover:bg-[#FF4D67]/20 transition"
          >
            Terminate Current Session
          </button>
        </div>

        {/* Live AI Engine & Tools Status */}
        <div className="forensic-panel rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F5F7FF] flex items-center gap-2">
            <Cpu className="h-5 w-5 text-[#00E5FF]" />
            Loaded Pretrained Models & Forensic Tools
          </h2>

          {!health ? (
            <p className="text-xs text-[#8994A8]">Checking backend diagnostics...</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(health.models || {}).map(([key, info]: [string, any]) => (
                <div
                  key={key}
                  className="rounded-xl border border-[#22314F] bg-[#080D19]/75 p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-[#F5F7FF] truncate">
                      {info.model_id || key}
                    </p>
                    <p className="text-[11px] text-[#8994A8] mt-0.5">
                      {info.description || key}
                      {info.error ? ` — ${info.error}` : ''}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-semibold border ${
                      info.loaded
                        ? 'border-[#23D5A0]/40 bg-[#23D5A0]/10 text-[#23D5A0]'
                        : 'border-[#FFB547]/40 bg-[#FFB547]/10 text-[#FFB547]'
                    }`}
                  >
                    {info.loaded ? 'LOADED' : 'DEMO/UNLOADED'}
                  </span>
                </div>
              ))}

              <div className="pt-2 border-t border-[#1D2B44]">
                <p className="text-xs font-semibold text-[#F5F7FF] flex items-center gap-1.5 mb-2">
                  <Wrench className="h-3.5 w-3.5 text-[#00E5FF]" />
                  Forensic Toolchain Status
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(health.tools || {}).map(([tool, status]) => (
                    <div
                      key={tool}
                      className="rounded-lg border border-[#1E2C47] bg-[#080D19] px-3 py-2 flex items-center justify-between text-[11px]"
                    >
                      <span className="font-mono text-[#8994A8]">{tool}</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[#23D5A0]">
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
    </div>
  );
}

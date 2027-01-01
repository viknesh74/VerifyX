import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Lock, UserCheck } from 'lucide-react';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { Logo } from '../components/Logo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';

export function LoginPage() {
  const { login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(identifier.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0E11] flex flex-col">
      <div className="h-[3px] w-full dubai-accent-rule" />
      <div dir="ltr" className="flex justify-end items-center gap-2 px-5 pt-4">
        <LanguageSwitcher />
        <ThemeToggle showLabel />
      </div>
      <div className="flex-1 forensic-grid flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-md space-y-6">
          <div className="flex justify-center">
            <Logo to="/" />
          </div>

          <div className="forensic-panel rounded-lg p-7 space-y-5">
            <div className="space-y-1 border-b border-[#232C36] pb-4">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#C8A252]">
                <Lock className="h-3.5 w-3.5" />
                {t('auth_badge')}
              </span>
              <h1 className="font-display text-xl font-bold text-[#F2F4F6]">{t('auth_title')}</h1>
              <p className="text-xs text-[#9AA6B2]">{t('auth_sub')}</p>
            </div>

            {error && (
              <div className="rounded border border-[#D64545]/45 bg-[#D64545]/12 px-4 py-3 text-xs text-[#F08080] flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#9AA6B2] mb-1.5">
                  {t('auth_user')}
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="investigator_id"
                  className="w-full rounded-md border border-[#303C49] bg-[#0B0E11] px-3.5 py-2.5 text-sm text-[#F2F4F6] placeholder:text-[#5B6775] focus:border-[#C8A252]/70 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9AA6B2] mb-1.5">
                  {t('auth_pass')}
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-md border border-[#303C49] bg-[#0B0E11] px-3.5 py-2.5 text-sm text-[#F2F4F6] placeholder:text-[#5B6775] focus:border-[#C8A252]/70 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#00734B] border border-[#109868]/60 px-5 py-2.5 text-sm font-semibold text-[#F2F4F6] hover:bg-[#008A5B] transition disabled:opacity-50"
              >
                <UserCheck className="h-4 w-4" />
                <span>{submitting ? '...' : t('auth_submit')}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </form>

            <div className="pt-4 border-t border-[#232C36] text-center text-xs text-[#9AA6B2]">
              <Link to="/register" className="text-[#C8A252] font-semibold hover:underline">
                {t('auth_register_link')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

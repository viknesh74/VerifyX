import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Cpu,
  FileText,
  Film,
  Fingerprint,
  Image as ImageIcon,
  Lock,
  Mic,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { Logo } from '../components/Logo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';

export function LandingPage() {
  const { user } = useAuth();
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-[#0B0E11] text-[#F2F4F6] flex flex-col">
      {/* Official Government Top Accent */}
      <div className="h-[3px] w-full dubai-accent-rule shrink-0" />
      <div dir="ltr" className="bg-[#080A0D] border-b border-[#232C36] px-4 sm:px-8 py-1.5 shrink-0">
        <div className="mx-auto max-w-6xl flex items-center justify-between text-[11px] font-medium text-[#9AA6B2]">
          <span className="inline-flex items-center gap-2">
            <Lock className="h-3 w-3 text-[#C8A252] shrink-0" />
            <span>{t('gov_bar')}</span>
          </span>
          <span className="hidden sm:inline text-[#C8A252]">{t('gov_tag')}</span>
        </div>
      </div>

      {/* Minimal, Calm Navigation (fixed LTR so Language Switcher never jumps sides) */}
      <header dir="ltr" className="sticky top-0 z-40 border-b border-[#232C36] bg-[#0F1419]/95 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <Logo to="/" />
          <div className="flex items-center gap-2.5">
            <LanguageSwitcher />
            <ThemeToggle />
            <Link
              to={user ? '/dashboard' : '/login'}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#00734B] border border-[#109868]/60 px-4 py-2 text-xs font-semibold text-[#F2F4F6] hover:bg-[#008A5B] transition"
            >
              <span>{user ? t('nav_start') : t('nav_login')}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Focused Hero — Balanced Centered Layout for Both LTR & RTL */}
        <section id="home" className="forensic-grid py-16 sm:py-24 border-b border-[#232C36]">
          <div className="mx-auto max-w-4xl px-4 sm:px-8 text-center">
            <div className="space-y-6 flex flex-col items-center">
              <div className="inline-flex items-center gap-2 rounded border border-[#C8A252]/40 bg-[#12171D] px-3.5 py-1.5 text-xs font-semibold text-[#C8A252]">
                <Shield className="h-3.5 w-3.5 shrink-0" />
                <span>{t('hero_badge')}</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-bold leading-[1.2] text-[#F2F4F6] max-w-3xl">
                {t('hero_title')}
              </h1>

              <p className="text-base sm:text-lg text-[#9AA6B2] leading-relaxed max-w-2xl">
                {t('hero_sub')}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  to={user ? '/dashboard/analyze' : '/login'}
                  className="inline-flex items-center gap-2 rounded-md bg-[#00734B] border border-[#109868]/60 px-6 py-3 text-sm font-semibold text-[#F2F4F6] hover:bg-[#008A5B] transition"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>{t('cta_verify')}</span>
                </Link>
                {!user && (
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-md border border-[#303C49] bg-[#12171D] px-6 py-3 text-sm font-medium text-[#F2F4F6] hover:border-[#C8A252]/60 transition"
                  >
                    <span>{t('auth_register_link')}</span>
                  </Link>
                )}
              </div>

              {/* Clean Supported Formats Strip */}
              <div className="flex flex-wrap items-center justify-center gap-5 pt-6 border-t border-[#232C36] w-full text-xs text-[#9AA6B2]">
                <span className="font-semibold text-[11px] text-[#6B7785]">
                  {t('supported_label')}
                </span>
                <span dir="ltr" className="inline-flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5 text-[#C8A252]" /> JPG • PNG • WEBP
                </span>
                <span dir="ltr" className="inline-flex items-center gap-1.5">
                  <Film className="h-3.5 w-3.5 text-[#C8A252]" /> MP4 • MOV • AVI
                </span>
                <span dir="ltr" className="inline-flex items-center gap-1.5">
                  <Mic className="h-3.5 w-3.5 text-[#C8A252]" /> WAV • MP3
                </span>
                <span dir="ltr" className="inline-flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-[#C8A252]" /> PDF • Scans
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Unique Differentiator: 3-Pillar Origin, Integrity & AI Check */}
        <section id="pillars" className="py-16 bg-[#0F1419] border-b border-[#232C36]">
          <div className="mx-auto max-w-6xl px-4 sm:px-8 space-y-10">
            <div className="max-w-2xl mx-auto text-center space-y-2">
              <span className="font-semibold text-xs text-[#C8A252]">
                {t('unique_eyebrow')}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F4F6]">
                {t('unique_title')}
              </h2>
              <p className="text-sm text-[#9AA6B2]">{t('unique_desc')}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { icon: Shield, title: t('pillar_1_title'), desc: t('pillar_1_desc') },
                { icon: Fingerprint, title: t('pillar_2_title'), desc: t('pillar_2_desc') },
                { icon: Cpu, title: t('pillar_3_title'), desc: t('pillar_3_desc') },
              ].map((p) => {
                const Icon = p.icon;
                return (
                  <div key={p.title} className="forensic-panel forensic-panel-hover rounded-lg p-6 space-y-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded border border-[#C8A252]/40 bg-[#00734B]/16 text-[#C8A252]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#F2F4F6]">{p.title}</h3>
                    <p className="text-sm text-[#9AA6B2] leading-relaxed">{p.desc}</p>
                  </div>
                );
              })}
            </div>

            {/* Clean Three-State Verdict Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="rounded-lg border border-[#16A36E]/40 bg-[#00734B]/12 p-4 space-y-1">
                <p className="font-mono text-xs font-semibold text-[#4CD4A0]">{t('verdict_verified')}</p>
                <p className="text-xs text-[#C7D0DA] leading-relaxed">{t('verdict_verified_desc')}</p>
              </div>
              <div className="rounded-lg border border-[#D64545]/40 bg-[#D64545]/10 p-4 space-y-1">
                <p className="font-mono text-xs font-semibold text-[#F08080]">{t('verdict_suspicious')}</p>
                <p className="text-xs text-[#C7D0DA] leading-relaxed">{t('verdict_suspicious_desc')}</p>
              </div>
              <div className="rounded-lg border border-[#C8A252]/40 bg-[#C8A252]/10 p-4 space-y-1">
                <p className="font-mono text-xs font-semibold text-[#E0C17A]">{t('verdict_unable')}</p>
                <p className="text-xs text-[#C7D0DA] leading-relaxed">{t('verdict_unable_desc')}</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Official Footer */}
      <footer className="bg-[#080A0D] py-6 border-t border-[#232C36]">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9AA6B2]">
          <span>{t('footer_note')}</span>
          <span className="font-mono text-[11px] text-[#6B7785]">C2PA • SHA-256 • PKCS#7 • AI Forensics</span>
        </div>
      </footer>
    </div>
  );
}

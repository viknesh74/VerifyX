import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FileSearch,
  FileText,
  Film,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Mic,
  PlusCircle,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';
import { api } from '../services/api';
import type { HealthStatus } from '../types';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { Logo } from '../components/Logo';
import { ThemeToggle } from '../components/ThemeToggle';

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { t, dir } = useI18n();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  const navItems = [
    { to: '/dashboard', label: t('sb_overview'), icon: LayoutDashboard, end: true },
    { to: '/dashboard/analyze', label: t('sb_new'), icon: PlusCircle },
    { to: '/dashboard/image', label: t('sb_image'), icon: ImageIcon },
    { to: '/dashboard/video', label: t('sb_video'), icon: Film },
    { to: '/dashboard/audio', label: t('sb_audio'), icon: Mic },
    { to: '/dashboard/document', label: t('sb_document'), icon: FileText },
    { to: '/dashboard/history', label: t('sb_history'), icon: History },
    { to: '/dashboard/reports', label: t('sb_reports'), icon: FileSearch },
    { to: '/dashboard/settings', label: t('sb_settings'), icon: Settings },
  ];

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null));
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const modelsReady = health
    ? Object.values(health.models || {}).filter((m: any) => m?.loaded).length
    : 0;
  const totalModels = health ? Object.keys(health.models || {}).length : 0;

  return (
    <div className="min-h-screen bg-[#0B0E11] text-[#F2F4F6] flex flex-col">
      <div className="h-[2px] w-full dubai-accent-rule shrink-0" />
      <div dir="ltr" className="bg-[#080A0D] border-b border-[#232C36] px-4 sm:px-7 py-1.5 flex items-center justify-between text-[11px] font-medium text-[#9AA6B2] shrink-0">
        <span className="inline-flex items-center gap-2">
          <Lock className="h-3 w-3 text-[#C8A252]" />
          <span>{t('gov_bar')}</span>
        </span>
        <span className="hidden md:inline text-[#C8A252]">{t('gov_tag')}</span>
      </div>

      <div className="flex-1 flex min-h-0">
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/75 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          className={`fixed inset-y-0 ${dir === 'rtl' ? 'right-0 border-l' : 'left-0 border-r'} z-50 border-[#232C36] bg-[#0F1419] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : dir === 'rtl' ? 'translate-x-full' : '-translate-x-full'
          }`}
          style={{ width: '248px' }}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#232C36]">
            <Logo to="/dashboard" />
            <button
              type="button"
              className="lg:hidden text-[#9AA6B2] hover:text-white"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="px-5 pt-4 pb-2">
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#6B7785]">
              {t('sb_modules')}
            </p>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-md px-3.5 py-2.5 text-[13px] font-medium transition ${
                      dir === 'rtl' ? 'border-r-2' : 'border-l-2'
                    } ${
                      isActive
                        ? 'bg-[#00734B]/18 text-[#F2F4F6] border-[#C8A252]'
                        : 'text-[#9AA6B2] hover:bg-[#161C23] hover:text-[#F2F4F6] border-transparent'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#C8A252]/85" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="p-4 border-t border-[#232C36] space-y-3 bg-[#0C1014]">
            <div className="rounded-md border border-[#232C36] bg-[#12171D] p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#9AA6B2] font-medium">{t('sb_engines')}</span>
                <span
                  className={`inline-flex items-center gap-1.5 font-mono text-[10px] ${
                    health ? 'text-[#4CD4A0]' : 'text-[#E0C17A]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      health ? 'bg-[#16A36E]' : 'bg-[#D49B38]'
                    }`}
                  />
                  {health ? t('sb_ready') : t('sb_standby')}
                </span>
              </div>
              <p className="font-mono text-[11px] text-[#9AA6B2] mt-1 tabular-nums">
                {health ? `${modelsReady}/${totalModels}` : '...'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 rounded-md border border-[#2A3440] bg-[#12171D] px-3 py-2 text-xs font-medium text-[#9AA6B2] hover:border-[#D64545]/50 hover:text-[#F08080] transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('sb_signout')}
            </button>
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          <header dir="ltr" className="sticky top-0 z-30 border-b border-[#232C36] bg-[#0F1419]/95 backdrop-blur-sm px-4 sm:px-7 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden rounded-md border border-[#2A3440] bg-[#12171D] p-2 text-[#F2F4F6]"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="hidden sm:inline text-xs font-semibold text-[#C8A252]">
                {t('hdr_console')}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <LanguageSwitcher />
              <ThemeToggle />
              <div className="text-right hidden md:block">
                <p className="text-xs font-semibold text-[#F2F4F6]">{user?.full_name}</p>
                <p className="text-[11px] text-[#9AA6B2]">{user?.role}</p>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#C8A252]/45 bg-[#00734B]/20 font-display text-xs font-semibold text-[#F2F4F6]">
                {user?.full_name?.charAt(0)?.toUpperCase() || 'V'}
              </div>
            </div>
          </header>

          <main className="flex-1 forensic-grid p-4 sm:p-7 overflow-y-auto">
            <div className="mx-auto max-w-6xl">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

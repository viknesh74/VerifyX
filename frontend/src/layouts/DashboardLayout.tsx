import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FileSearch,
  FileText,
  Film,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  PlusCircle,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/api';
import type { HealthStatus } from '../types';
import { Logo } from '../components/Logo';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/analyze', label: 'New Analysis', icon: PlusCircle },
  { to: '/dashboard/image', label: 'Image Detection', icon: ImageIcon },
  { to: '/dashboard/video', label: 'Video Detection', icon: Film },
  { to: '/dashboard/audio', label: 'Audio Detection', icon: Mic },
  { to: '/dashboard/document', label: 'Document Verification', icon: FileText },
  { to: '/dashboard/history', label: 'Analysis History', icon: History },
  { to: '/dashboard/reports', label: 'Reports', icon: FileSearch },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [health, setHealth] = useState<HealthStatus | null>(null);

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
    <div className="min-h-screen bg-[#080D19] text-[#F5F7FF] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-68 border-r border-[#1A2742] bg-[#0B1222] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ width: '264px' }}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-[#1A2742]">
          <Logo to="/dashboard" />
          <button
            type="button"
            className="lg:hidden text-[#8994A8] hover:text-white"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-gradient-to-r from-[#00E5FF]/15 to-[#3867FF]/12 text-[#00E5FF] border border-[#00E5FF]/30 shadow-glow-sm'
                      : 'text-[#8994A8] hover:bg-[#131E30] hover:text-[#F5F7FF] border border-transparent'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#1A2742] space-y-3">
          <div className="rounded-xl border border-[#1E2E4A] bg-[#101827] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#8994A8]">AI Engine Status</span>
              <span
                className={`inline-flex items-center gap-1 font-mono text-[11px] ${
                  health ? 'text-[#23D5A0]' : 'text-[#FFB547]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    health ? 'bg-[#23D5A0] animate-pulse' : 'bg-[#FFB547]'
                  }`}
                />
                {health ? 'ONLINE' : 'CONNECTING'}
              </span>
            </div>
            <p className="font-mono text-[11px] text-[#8994A8] mt-1">
              {health ? `${modelsReady}/${totalModels} AI models loaded` : 'Probing backend API...'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#243452] bg-[#101827] px-3 py-2 text-xs font-medium text-[#8994A8] hover:border-[#FF4D67]/40 hover:text-[#FF4D67] transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-[#1A2742] bg-[#080D19]/90 backdrop-blur-md px-4 sm:px-7 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-[#22314F] bg-[#101827] p-2 text-[#F5F7FF]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-[#8994A8]">
              <ShieldCheck className="h-4 w-4 text-[#00E5FF]" />
              <span>DUBAI POLICE DEEPFAKEX CHALLENGE // FORENSIC CONSOLE</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-[#F5F7FF]">{user?.full_name}</p>
              <p className="text-[11px] text-[#8994A8]">
                {user?.role} • {user?.organization}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#00E5FF]/40 bg-[#131E30] font-display text-sm font-bold text-[#00E5FF]">
              {user?.full_name?.charAt(0)?.toUpperCase() || 'V'}
            </div>
          </div>
        </header>

        <main className="flex-1 forensic-grid p-4 sm:p-7 overflow-y-auto">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

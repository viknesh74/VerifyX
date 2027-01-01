import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  HelpCircle,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { FinalStatus, ImageDetectionStatus } from '../types';

export function normalizeImageDetectionStatus(raw?: string | null): ImageDetectionStatus | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase().replace(/_/g, ' ');
  if (upper === 'AI GENERATED') return 'AI GENERATED';
  if (upper === 'DEEPFAKE DETECTED' || upper === 'DEEPFAKE FACE') return 'DEEPFAKE DETECTED';
  if (upper === 'AUTHENTIC LIKELY') return 'AUTHENTIC LIKELY';
  if (upper === 'INCONCLUSIVE') return 'INCONCLUSIVE';
  if (upper === 'ANALYSIS FAILED') return 'ANALYSIS FAILED';
  return null;
}

export function ImageStatusBadge({
  status,
  size = 'md',
}: {
  status: ImageDetectionStatus;
  size?: 'sm' | 'md' | 'lg';
}) {
  const iconCls = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const styles: Record<ImageDetectionStatus, { wrap: string; icon: JSX.Element }> = {
    'AUTHENTIC LIKELY': {
      wrap: 'border-[#16A36E]/45 bg-[#00734B]/18 text-[#4CD4A0]',
      icon: <ShieldCheck className={iconCls} />,
    },
    'AI GENERATED': {
      wrap: 'border-[#D64545]/50 bg-[#D64545]/15 text-[#F08080]',
      icon: <Cpu className={iconCls} />,
    },
    'DEEPFAKE DETECTED': {
      wrap: 'border-[#D64545]/55 bg-[#D64545]/18 text-[#F08080]',
      icon: <ShieldAlert className={iconCls} />,
    },
    INCONCLUSIVE: {
      wrap: 'border-[#C8A252]/45 bg-[#C8A252]/12 text-[#E0C17A]',
      icon: <HelpCircle className={iconCls} />,
    },
    'ANALYSIS FAILED': {
      wrap: 'border-[#D64545]/45 bg-[#D64545]/12 text-[#F08A8A]',
      icon: <AlertCircle className={iconCls} />,
    },
  };

  const sizeClass =
    size === 'sm'
      ? 'px-2.5 py-0.5 text-[11px]'
      : size === 'lg'
      ? 'px-4 py-1.5 text-xs'
      : 'px-3 py-1 text-[11px]';

  const cfg = styles[status] || styles.INCONCLUSIVE;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border font-mono font-semibold uppercase tracking-wider ${sizeClass} ${cfg.wrap}`}
    >
      {cfg.icon}
      <span>{status}</span>
    </span>
  );
}

export function StatusBadge({ status, size = 'md' }: { status: FinalStatus; size?: 'sm' | 'md' | 'lg' }) {
  const styles: Record<FinalStatus, { wrap: string; icon: JSX.Element }> = {
    VERIFIED: {
      wrap: 'border-[#16A36E]/45 bg-[#00734B]/18 text-[#4CD4A0]',
      icon: <CheckCircle2 className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />,
    },
    SUSPICIOUS: {
      wrap: 'border-[#D64545]/50 bg-[#D64545]/15 text-[#F08080]',
      icon: <ShieldAlert className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />,
    },
    'UNABLE TO VERIFY': {
      wrap: 'border-[#C8A252]/45 bg-[#C8A252]/12 text-[#E0C17A]',
      icon: <HelpCircle className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />,
    },
  };

  const sizeClass =
    size === 'sm'
      ? 'px-2.5 py-0.5 text-[11px]'
      : size === 'lg'
      ? 'px-4 py-1.5 text-xs'
      : 'px-3 py-1 text-[11px]';

  const cfg = styles[status] || styles['UNABLE TO VERIFY'];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border font-mono font-semibold uppercase tracking-wider ${sizeClass} ${cfg.wrap}`}
    >
      {cfg.icon}
      <span>{status}</span>
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: 'info' | 'low' | 'medium' | 'high' }) {
  const map = {
    high: 'border-[#D64545]/45 bg-[#D64545]/15 text-[#F08080]',
    medium: 'border-[#D49B38]/45 bg-[#D49B38]/12 text-[#E6BC6E]',
    low: 'border-[#5B8DB8]/40 bg-[#5B8DB8]/12 text-[#91BBE0]',
    info: 'border-[#00734B]/45 bg-[#00734B]/16 text-[#4CD4A0]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider border ${map[severity]}`}
    >
      {severity === 'high' && <AlertTriangle className="h-3 w-3" />}
      {severity}
    </span>
  );
}

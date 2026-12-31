import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';
import type { FinalStatus } from '../types';

export function StatusBadge({ status, size = 'md' }: { status: FinalStatus; size?: 'sm' | 'md' | 'lg' }) {
  const styles: Record<FinalStatus, { wrap: string; icon: JSX.Element }> = {
    VERIFIED: {
      wrap: 'border-[#23D5A0]/40 bg-[#23D5A0]/10 text-[#23D5A0]',
      icon: <CheckCircle2 className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />,
    },
    SUSPICIOUS: {
      wrap: 'border-[#FF4D67]/45 bg-[#FF4D67]/12 text-[#FF4D67]',
      icon: <ShieldAlert className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />,
    },
    'UNABLE TO VERIFY': {
      wrap: 'border-[#FFB547]/45 bg-[#FFB547]/12 text-[#FFB547]',
      icon: <HelpCircle className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />,
    },
  };

  const sizeClass =
    size === 'sm'
      ? 'px-2.5 py-0.5 text-[11px]'
      : size === 'lg'
      ? 'px-4 py-1.5 text-sm'
      : 'px-3 py-1 text-xs';

  const cfg = styles[status] || styles['UNABLE TO VERIFY'];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold tracking-wide ${sizeClass} ${cfg.wrap}`}
    >
      {cfg.icon}
      <span>{status}</span>
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: 'info' | 'low' | 'medium' | 'high' }) {
  const map = {
    high: 'border-[#FF4D67]/40 bg-[#FF4D67]/15 text-[#FF4D67]',
    medium: 'border-[#FFB547]/40 bg-[#FFB547]/15 text-[#FFB547]',
    low: 'border-[#3867FF]/40 bg-[#3867FF]/15 text-[#93B4FF]',
    info: 'border-[#00E5FF]/35 bg-[#00E5FF]/10 text-[#00E5FF]',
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

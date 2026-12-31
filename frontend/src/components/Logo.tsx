import { Link } from 'react-router-dom';

interface LogoProps {
  to?: string;
  compact?: boolean;
}

export function Logo({ to = '/', compact = false }: LogoProps) {
  return (
    <Link to={to} className="inline-flex items-center gap-3 group focus:outline-none">
      <div className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#00E5FF]/35 bg-[#101827] shadow-glow-sm transition group-hover:border-[#00E5FF]/70">
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="h-6 w-6"
          aria-hidden="true"
        >
          <path
            d="M18 3L30 9.5V26.5L18 33L6 26.5V9.5L18 3Z"
            stroke="#3867FF"
            strokeWidth="1.6"
          />
          <path
            d="M11 14.5L18 24.5L25 14.5"
            stroke="#00E5FF"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="11" r="2" fill="#00E5FF" />
          <path
            d="M9 18H12.5M23.5 18H27"
            stroke="#00E5FF"
            strokeOpacity="0.6"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col">
          <span className="font-display text-lg font-bold tracking-wider text-[#F5F7FF] leading-none">
            VERIFY<span className="text-[#00E5FF]">X</span>
          </span>
          <span className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8994A8] mt-1">
            Forensics Lab
          </span>
        </div>
      )}
    </Link>
  );
}

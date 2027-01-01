import { Link } from 'react-router-dom';

interface LogoProps {
  to?: string;
  compact?: boolean;
}

export function Logo({ to = '/', compact = false }: LogoProps) {
  return (
    <Link to={to} dir="ltr" className="inline-flex items-center gap-3 group focus:outline-none shrink-0">
      {/* Official Government Shield & Eight-Point Heritage Emblem */}
      <div className="relative flex h-10 w-10 items-center justify-center rounded-md border border-[#C8A252]/45 bg-[#12171D] transition group-hover:border-[#C8A252]/80">
        <svg viewBox="0 0 40 40" fill="none" className="h-7 w-7" aria-hidden="true">
          <path
            d="M20 3L33 8V19.5C33 27.6 27.4 33.9 20 37C12.6 33.9 7 27.6 7 19.5V8L20 3Z"
            fill="#00734B"
            fillOpacity="0.22"
            stroke="#C8A252"
            strokeWidth="1.5"
          />
          {/* Inner 8-point geometric star */}
          <path
            d="M20 9.5L22.3 15.2L28 13L25.8 18.7L30.5 20.5L25.8 22.3L28 28L22.3 25.8L20 30.5L17.7 25.8L12 28L14.2 22.3L9.5 20.5L14.2 18.7L12 13L17.7 15.2L20 9.5Z"
            stroke="#C8A252"
            strokeOpacity="0.85"
            strokeWidth="1.1"
            fill="none"
          />
          <circle cx="20" cy="20.5" r="2.2" fill="#109868" stroke="#F2F4F6" strokeWidth="0.9" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-tight">
          <div className="flex items-center gap-2">
            <span className="font-display text-[17px] font-bold tracking-[0.06em] text-[#F2F4F6]">
              VERIFY<span className="text-[#C8A252]">X</span>
            </span>
            <span className="text-[11px] font-arabic font-medium text-[#C8A252]/90 border-l border-[#2B3540] pl-2">
              حكومة دبي
            </span>
          </div>
          <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#9AA6B2] mt-0.5">
            Dubai Digital Forensics
          </span>
        </div>
      )}
    </Link>
  );
}

import { Globe } from 'lucide-react';
import { LANGUAGES, type LangCode, useI18n } from '../hooks/useI18n';

export function LanguageSwitcher() {
  const { lang, setLang } = useI18n();

  return (
    <div dir="ltr" className="inline-flex items-center gap-1.5 rounded-md border border-[#303C49] bg-[#12171D] px-2 py-1 text-xs text-[#9AA6B2] shrink-0">
      <Globe className="h-3.5 w-3.5 text-[#C8A252] shrink-0" />
      <select
        aria-label="Select Language"
        value={lang}
        onChange={(e) => setLang(e.target.value as LangCode)}
        className="bg-transparent text-xs font-medium text-[#F2F4F6] focus:outline-none cursor-pointer pr-1"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} className="bg-[#12171D] text-[#F2F4F6]">
            {l.nativeLabel}
          </option>
        ))}
      </select>
    </div>
  );
}

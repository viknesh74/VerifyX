import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

interface ThemeToggleProps {
  showLabel?: boolean;
}

export function ThemeToggle({ showLabel = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isLight ? 'Switch to Dark Command Mode' : 'Switch to Official Light Mode'}
      aria-label={isLight ? 'Switch to Dark Command Mode' : 'Switch to Official Light Mode'}
      className="inline-flex items-center gap-1.5 rounded-md border border-[#303C49] bg-[#12171D] px-2.5 py-1.5 text-xs font-medium text-[#9AA6B2] hover:border-[#C8A252]/60 hover:text-[#F2F4F6] transition"
    >
      {isLight ? (
        <Moon className="h-3.5 w-3.5 text-[#8C6B1F]" />
      ) : (
        <Sun className="h-3.5 w-3.5 text-[#C8A252]" />
      )}
      {showLabel && <span>{isLight ? 'Dark Mode' : 'Light Mode'}</span>}
    </button>
  );
}

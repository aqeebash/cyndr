import { Settings2 } from 'lucide-react';
import type { ReactNode } from 'react';

interface SettingsMenuProps {
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export function SettingsMenu({ open, onToggle, children }: SettingsMenuProps) {
  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) onToggle();
      }}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-label="More settings"
        aria-expanded={open}
        title="More settings"
        className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-card text-ink-2 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <Settings2 size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <div
        className={`absolute right-0 top-full z-40 mt-2 w-72 rounded-card border border-line bg-card p-4 shadow-card ${open ? '' : 'hidden'}`}
      >
        {children}
      </div>
    </div>
  );
}

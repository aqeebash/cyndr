import { Compass, Settings, SquareTerminal, Star, type LucideIcon } from 'lucide-react';
import type { Theme } from '../lib/preferences';
import { ThemeToggle } from './ThemeToggle';

export type RailItem = 'browse' | 'favorites' | 'my-commands' | 'settings';

interface IconRailProps {
  active: RailItem;
  onNavigate: (item: RailItem) => void;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
}

const items: Array<{ id: RailItem; label: string; Icon: LucideIcon }> = [
  { id: 'browse', label: 'Browse', Icon: Compass },
  { id: 'favorites', label: 'Favorites', Icon: Star },
  { id: 'my-commands', label: 'My commands', Icon: SquareTerminal },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export function IconRail({ active, onNavigate, theme, onThemeChange }: IconRailProps) {
  return (
    <nav
      aria-label="Main navigation"
      className="sticky top-6 flex h-[calc(100vh-3rem)] w-[72px] shrink-0 flex-col items-center gap-6 py-1"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink text-on-solid">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path d="M9 5 4 12l5 7M15 5l5 7-5 7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>

      <div className="flex flex-col gap-2">
        {items.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            aria-label={label}
            aria-current={active === id ? 'page' : undefined}
            title={label}
            onClick={() => onNavigate(id)}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
              active === id
                ? 'bg-ink text-on-solid'
                : 'text-ink-2 hover:bg-card hover:text-ink'
            }`}
          >
            <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        ))}
      </div>

      <div className="mt-auto">
        <ThemeToggle value={theme} onChange={onThemeChange} />
      </div>
    </nav>
  );
}

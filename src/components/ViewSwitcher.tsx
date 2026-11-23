import type { AppView } from '../hooks/useHashView';

interface ViewSwitcherProps {
  active: AppView;
  onNavigate: (view: AppView) => void;
}

const options: Array<{ value: Exclude<AppView, 'command'>; label: string }> = [
  { value: 'browse', label: 'Browse' },
  { value: 'favorites', label: 'Favorites' },
  { value: 'mine', label: 'Mine' },
  { value: 'flags', label: 'Flags' },
  { value: 'builder', label: 'Builder' },
  { value: 'templates', label: 'Templates' },
  { value: 'collections', label: 'Collections' },
  { value: 'workflows', label: 'Workflows' },
  { value: 'packs', label: 'Packs' },
  { value: 'settings', label: 'Settings' },
];

export function ViewSwitcher({ active, onNavigate }: ViewSwitcherProps) {
  return (
    <div
      role="radiogroup"
      aria-label="View"
      className="chip-scroll flex w-full gap-1 overflow-x-auto rounded-full bg-panel p-1"
    >
      {options.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={active === value}
          data-testid={`nav-${value}`}
          onClick={() => onNavigate(value)}
          className={`h-9 shrink-0 rounded-full px-3 text-chip font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
            active === value ? 'bg-ink text-on-solid' : 'text-ink-2 hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

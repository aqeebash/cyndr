import type { ViewMode } from '../lib/selectTasks';

interface ViewSwitcherProps {
  active: ViewMode;
  onNavigate: (view: ViewMode) => void;
}

const options: Array<{ value: ViewMode; label: string }> = [
  { value: 'browse', label: 'Browse' },
  { value: 'favorites', label: 'Favorites' },
  { value: 'mine', label: 'Mine' },
];

export function ViewSwitcher({ active, onNavigate }: ViewSwitcherProps) {
  return (
    <div role="radiogroup" aria-label="View" className="flex w-full gap-1 rounded-full bg-panel p-1">
      {options.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={active === value}
          data-testid={`nav-${value}`}
          onClick={() => onNavigate(value)}
          className={`h-9 flex-1 rounded-full text-chip font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
            active === value ? 'bg-ink text-on-solid' : 'text-ink-2 hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

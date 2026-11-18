import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import type { Theme } from '../lib/preferences';

interface ThemeToggleProps {
  value: Theme;
  onChange: (theme: Theme) => void;
}

const options: Array<{ value: Theme; label: string; Icon: LucideIcon }> = [
  { value: 'system', label: 'System theme', Icon: Monitor },
  { value: 'light', label: 'Light theme', Icon: Sun },
  { value: 'dark', label: 'Dark theme', Icon: Moon },
];

export function ThemeToggle({ value, onChange }: ThemeToggleProps) {
  return (
    <div
      role="group"
      aria-label="Theme"
      className="flex flex-col gap-0.5 rounded-full bg-panel p-1"
    >
      {options.map(({ value: option, label, Icon }) => (
        <button
          key={option}
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
            value === option
              ? 'bg-card text-ink shadow-card'
              : 'text-ink-2 hover:text-ink'
          }`}
        >
          <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

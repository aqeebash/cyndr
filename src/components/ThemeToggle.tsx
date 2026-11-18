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
      className="flex items-center gap-0.5 rounded-md border border-slate-300 p-0.5 dark:border-slate-700"
    >
      {options.map(({ value: option, label, Icon }) => (
        <button
          key={option}
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={`rounded p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
            value === option
              ? 'bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-50'
              : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <Icon size={15} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

import type { VerifiedFilter as VerifiedFilterValue } from '../lib/preferences';

interface VerifiedFilterProps {
  value: VerifiedFilterValue;
  onChange: (value: VerifiedFilterValue) => void;
}

const options: Array<{ value: VerifiedFilterValue; label: string; testId: string }> = [
  { value: 'all', label: 'All', testId: 'verified-all' },
  { value: 'verified', label: 'Verified only', testId: 'verified-only' },
  { value: 'unverified', label: 'Unverified only', testId: 'unverified-only' },
];

export function VerifiedFilter({ value, onChange }: VerifiedFilterProps) {
  return (
    <div role="radiogroup" aria-label="Verification filter" className="flex items-center gap-1">
      <span className="mr-1 text-body text-ink-2">Verification</span>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          data-testid={option.testId}
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={`h-9 rounded-full px-3 text-chip transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
            value === option.value
              ? 'bg-ink font-semibold text-on-solid'
              : 'border border-line bg-card text-ink-2 hover:text-ink'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

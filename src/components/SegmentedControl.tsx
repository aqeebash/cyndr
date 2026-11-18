export type ResultView = 'cards' | 'list';

interface SegmentedControlProps {
  value: ResultView;
  onChange: (value: ResultView) => void;
}

const options: Array<{ value: ResultView; label: string }> = [
  { value: 'cards', label: 'Cards' },
  { value: 'list', label: 'List' },
];

export function SegmentedControl({ value, onChange }: SegmentedControlProps) {
  return (
    <div role="group" aria-label="Result view" className="flex items-center gap-1 rounded-full bg-card p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          data-testid={`view-${option.value}`}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`rounded-full px-3 py-1.5 text-chip transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
            value === option.value
              ? 'border border-line bg-bg font-semibold text-ink shadow-card'
              : 'border border-transparent text-ink-2 hover:text-ink'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

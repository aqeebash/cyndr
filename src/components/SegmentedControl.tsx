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
    <div role="radiogroup" aria-label="Result view" className="flex shrink-0 items-center gap-1 rounded-full bg-panel p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          data-testid={`view-${option.value}`}
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={`h-8 rounded-full px-3 text-chip transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
            value === option.value ? 'bg-ink font-semibold text-on-solid' : 'text-ink-2 hover:text-ink'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

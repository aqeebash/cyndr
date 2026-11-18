interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  testId?: string;
}

/** Accessible switch with a 44px touch target; no native checkbox styling. */
export function Switch({ checked, onChange, label, testId }: SwitchProps) {
  return (
    <span className="inline-flex min-h-11 items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        data-testid={testId}
        onClick={() => onChange(!checked)}
        className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
          checked ? 'bg-ink' : 'bg-panel'
        }`}
      >
        <span
          aria-hidden="true"
          className={`block h-5 w-5 rounded-full transition-transform duration-150 ${
            checked ? '-translate-x-1 bg-on-solid' : 'translate-x-1 bg-ink-2'
          }`}
        />
      </button>
      <span className="text-body text-ink-2">{label}</span>
    </span>
  );
}

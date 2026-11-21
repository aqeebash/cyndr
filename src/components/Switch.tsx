import { useId } from 'react';
import type { KeyboardEvent } from 'react';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  testId?: string;
}

/** Accessible capsule switch with a 40x22 track and an 18px knob. */
export function Switch({ checked, onChange, label, testId }: SwitchProps) {
  const id = useId();
  const toggle = () => onChange(!checked);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      toggle();
    }
  };

  return (
    <label htmlFor={id} className="inline-flex min-h-11 cursor-pointer items-center gap-2">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        data-testid={testId}
        onClick={toggle}
        onKeyDown={handleKeyDown}
        className={`relative inline-flex h-[22px] w-10 shrink-0 items-center rounded-full border p-[2px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none ${
          checked ? 'border-accent bg-accent' : 'border-line bg-panel'
        }`}
      >
        <span
          aria-hidden="true"
          className={`block h-[18px] w-[18px] rounded-full bg-ink ring-1 ring-on-solid/60 transition-transform duration-150 motion-reduce:transition-none ${
            checked ? 'translate-x-[18px]' : 'translate-x-0'
          }`}
        />
      </button>
      <span className="text-body text-ink-2">{label}</span>
    </label>
  );
}

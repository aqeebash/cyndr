import { Info } from 'lucide-react';
import { useId, useState } from 'react';
import { SPEED_DISCLAIMER } from '../lib/content';

export function SpeedInfo() {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false);
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={tooltipId}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-card px-3 text-chip font-medium text-ink-2 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <Info size={16} strokeWidth={1.75} aria-hidden="true" />
        Sort: Typical speed
      </button>

      {open && (
        <div
          id={tooltipId}
          role="tooltip"
          className="absolute right-0 top-full z-30 mt-2 w-72 rounded-card border border-line bg-card p-4 text-body leading-relaxed text-ink-2 shadow-card"
        >
          {SPEED_DISCLAIMER}
        </div>
      )}
    </div>
  );
}

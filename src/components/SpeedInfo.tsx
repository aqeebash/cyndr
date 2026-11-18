import { Info } from 'lucide-react';
import { useId, useState } from 'react';
import { SPEED_DISCLAIMER } from '../lib/content';

export function SpeedInfo() {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-body text-ink-2">
      Ordered by typical speed
      <span className="relative inline-flex">
        <button
          type="button"
          data-testid="speed-info"
          aria-label="About typical speed ordering"
          aria-expanded={open}
          aria-controls={tooltipId}
          onClick={() => setOpen((current) => !current)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false);
          }}
          className="flex h-8 w-8 items-center justify-center rounded-full text-ink-2 transition-colors duration-150 hover:bg-card hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <Info size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
        {open && (
          <span
            id={tooltipId}
            role="tooltip"
            className="absolute right-0 top-full z-30 mt-2 block w-72 rounded-card border border-line bg-card p-4 text-body leading-relaxed text-ink-2 shadow-card"
          >
            {SPEED_DISCLAIMER}
          </span>
        )}
      </span>
    </span>
  );
}

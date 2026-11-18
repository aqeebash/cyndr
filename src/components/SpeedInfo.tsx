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
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        <Info size={14} aria-hidden="true" />
        Ordered by typical speed
      </button>

      {open && (
        <div
          id={tooltipId}
          role="tooltip"
          className="absolute left-0 top-full z-20 mt-2 w-72 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          {SPEED_DISCLAIMER}
        </div>
      )}
    </div>
  );
}

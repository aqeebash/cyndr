import { Info } from 'lucide-react';
import { SPEED_DISCLAIMER } from '../lib/content';
import { Popover } from './Popover';

export function SpeedInfo() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-body text-ink-2">
      Ordered by typical speed
      <Popover
        id="speed-info"
        testId="speed-info"
        ariaLabel="About typical speed ordering"
        label={<Info size={16} strokeWidth={1.75} aria-hidden="true" />}
        triggerClassName="flex h-8 w-8 items-center justify-center rounded-full text-ink-2 transition-colors duration-150 hover:bg-card hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        panelClassName="w-72"
      >
        {SPEED_DISCLAIMER}
      </Popover>
    </span>
  );
}

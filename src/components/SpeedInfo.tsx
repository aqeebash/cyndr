import { Info } from 'lucide-react';
import type { PackOrdering } from '../data/types';
import { SPEED_DISCLAIMER } from '../lib/content';
import { Popover } from './Popover';

interface SpeedInfoProps {
  ordering?: PackOrdering;
}

export function SpeedInfo({ ordering = 'speed' }: SpeedInfoProps) {
  const listed = ordering === 'listed';

  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-body text-ink-2">
      {listed ? 'Listed order' : 'Ordered by typical speed'}
      <Popover
        id="speed-info"
        testId="speed-info"
        ariaLabel="About command ordering"
        label={<Info size={16} strokeWidth={1.75} aria-hidden="true" />}
        triggerClassName="flex h-8 w-8 items-center justify-center rounded-full text-ink-2 transition-colors duration-150 hover:bg-card hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        panelClassName="w-72"
      >
        {listed
          ? `This pack keeps the order in the data file. Typical speed is shown for reference only. ${SPEED_DISCLAIMER}`
          : SPEED_DISCLAIMER}
      </Popover>
    </span>
  );
}

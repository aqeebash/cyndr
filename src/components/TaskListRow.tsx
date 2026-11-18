import { ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Manager, Task, Variant } from '../data/types';
import { sortVariants } from '../search/ranking';
import { CopyButton } from './CopyButton';
import { VariantRow } from './VariantRow';

interface TaskListRowProps {
  task: Task;
  managers: Manager[];
  preferredManagers?: string[];
  variants?: Variant[];
}

const NO_PREFERRED_MANAGERS: string[] = [];

export function TaskListRow({
  task,
  managers,
  preferredManagers = NO_PREFERRED_MANAGERS,
  variants: selectedVariants,
}: TaskListRowProps) {
  const [expanded, setExpanded] = useState(false);
  const variants = useMemo(
    () => selectedVariants ?? sortVariants(task.variants, managers, preferredManagers),
    [selectedVariants, task.variants, managers, preferredManagers],
  );
  const managerById = useMemo(
    () => new Map(managers.map((manager) => [manager.id, manager])),
    [managers],
  );
  const fastest = variants[0];
  const fastestManager = fastest ? managerById.get(fastest.manager) : undefined;

  return (
    <article data-testid="task-row" className="rounded-card border border-line bg-card shadow-card">
      <div className="flex items-center gap-3 p-4">
        <button
          type="button"
          data-testid={`row-toggle-${task.id}`}
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <ChevronRight
            size={18}
            strokeWidth={1.75}
            aria-hidden="true"
            className={`shrink-0 text-ink-2 transition-transform duration-150 ${expanded ? 'rotate-90' : ''}`}
          />
          <span className="min-w-0">
            <span className="block truncate text-card-title font-semibold text-ink">{task.title}</span>
            <span className="block truncate text-body text-ink-2">{task.description}</span>
          </span>
        </button>
        {fastest && (
          <>
            <code className="hidden max-w-[38%] truncate font-mono text-command text-ink panel:block">
              {fastest.command}
            </code>
            <CopyButton
              command={fastest.command}
              label={`Copy ${fastestManager?.name ?? fastest.manager} command`}
              variant="solid"
            />
          </>
        )}
      </div>
      {expanded && (
        <div className="flex flex-col gap-2 border-t border-line p-4 pt-3">
          {variants.map((variant, index) => (
            <VariantRow
              key={`${variant.manager}-${index}`}
              variant={variant}
              manager={managerById.get(variant.manager)}
              isFastest={index === 0}
            />
          ))}
        </div>
      )}
    </article>
  );
}

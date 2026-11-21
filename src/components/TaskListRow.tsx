import { ChevronRight } from 'lucide-react';
import { useId, useMemo, useRef, useState, type MouseEvent, type KeyboardEvent } from 'react';
import type { Manager, PackOrdering, Task, Variant } from '../data/types';
import { sortVariants } from '../search/ranking';
import { Badge } from './Badge';
import { CommandText } from './CommandText';
import { CopyButton } from './CopyButton';
import { FavoriteButton } from './FavoriteButton';
import { VariantRow } from './VariantRow';

interface TaskListRowProps {
  task: Task;
  managers: Manager[];
  preferredManagers?: string[];
  ordering?: PackOrdering;
  variants?: Variant[];
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
}

const NO_PREFERRED_MANAGERS: string[] = [];

export function TaskListRow({
  task,
  managers,
  preferredManagers = NO_PREFERRED_MANAGERS,
  ordering = 'speed',
  variants: selectedVariants,
  isFavorite = false,
  onToggleFavorite,
}: TaskListRowProps) {
  const [expanded, setExpanded] = useState(false);
  const rowRef = useRef<HTMLElement>(null);
  const detailsId = useId();
  const variants = useMemo(
    () => selectedVariants ?? sortVariants(task.variants, managers, preferredManagers, ordering),
    [selectedVariants, task.variants, managers, preferredManagers, ordering],
  );
  const managerById = useMemo(
    () => new Map(managers.map((manager) => [manager.id, manager])),
    [managers],
  );
  const fastest = variants[0];
  const fastestManager = fastest ? managerById.get(fastest.manager) : undefined;

  function toggle(): void {
    setExpanded((current) => !current);
  }

  function handleRowClick(event: MouseEvent<HTMLElement>): void {
    if (event.target instanceof Element && event.target.closest('button')) return;
    toggle();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();

    const rows = [...document.querySelectorAll<HTMLElement>('[data-testid="task-row"]')];
    const current = rowRef.current ? rows.indexOf(rowRef.current) : -1;
    if (current < 0) return;

    const next = rows[current + (event.key === 'ArrowDown' ? 1 : -1)];
    next?.querySelector<HTMLButtonElement>('[data-testid^="row-toggle-"]')?.focus();
  }

  return (
    <article
      ref={rowRef}
      data-testid="task-row"
      onClick={handleRowClick}
      className="flex min-w-0 flex-col rounded-row border border-line bg-card px-3 py-2"
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          data-testid={`row-toggle-${task.id}`}
          aria-expanded={expanded}
          aria-controls={detailsId}
          onClick={(event) => {
            event.stopPropagation();
            toggle();
          }}
          onKeyDown={handleKeyDown}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-2 transition-colors duration-150 hover:bg-panel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <ChevronRight
            size={18}
            strokeWidth={1.75}
            aria-hidden="true"
            className={`transition-transform duration-150 ${expanded ? 'rotate-90' : ''}`}
          />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-body font-semibold text-ink">{task.title}</h2>
            {task.verified ? (
              <Badge
                tone="accent"
                title={task.verifiedOn ? `Verified on ${task.verifiedOn}` : 'Verified'}
              >
                Verified
              </Badge>
            ) : (
              <Badge tone="dashed" title="unverified — check the official docs">
                unverified
              </Badge>
            )}
          </div>
          <p className="truncate text-section-label text-ink-2">{task.description}</p>
        </div>

        {fastest && (
          <>
            <code className="hidden max-w-[38%] truncate font-mono text-command text-ink panel:block">
              <CommandText text={fastest.command} />
            </code>
            <CopyButton
              command={fastest.command}
              label={`Copy ${fastestManager?.name ?? fastest.manager} command`}
              variant="solid"
              testId={`copy-${task.id}-${fastest.manager}`}
            />
          </>
        )}

        {onToggleFavorite && (
          <FavoriteButton
            active={isFavorite}
            subject={`task ${task.title}`}
            onToggle={() => onToggleFavorite(task.id)}
            testId={`star-task-${task.id}`}
          />
        )}
      </div>

      {expanded && (
        <div id={detailsId} className="mt-2 flex flex-col gap-2 border-t border-line pt-3">
          {variants.map((variant, index) => (
            <VariantRow
              key={`${variant.manager}-${index}`}
              variant={variant}
              manager={managerById.get(variant.manager)}
              isFastest={ordering === 'speed' && index === 0}
            />
          ))}
        </div>
      )}
    </article>
  );
}

import type { Manager } from '../data/types';
import { Badge } from './Badge';

interface FilterChipsProps {
  managers: Manager[];
  counts: Record<string, number>;
  allCount: number;
  selected: string[];
  onToggle: (id: string) => void;
  onClear: () => void;
}

export function FilterChips({
  managers,
  counts,
  allCount,
  selected,
  onToggle,
  onClear,
}: FilterChipsProps) {
  const allActive = selected.length === 0;

  const appearance = (active: boolean): string =>
    active
      ? 'border border-ink bg-ink text-on-solid'
      : 'border border-line bg-card text-ink-2 hover:text-ink';

  return (
    <div
      role="group"
      aria-label="Filter by manager"
      className="flex min-w-0 gap-2 overflow-x-auto pb-1 wide:flex-wrap wide:overflow-visible"
    >
      <button
        type="button"
        data-testid="chip-all"
        aria-pressed={allActive}
        onClick={onClear}
        className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-chip font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${appearance(allActive)}`}
      >
        All
        <Badge tone="count" decorative>
          {allCount}
        </Badge>
      </button>

      {managers.map((manager) => {
        const active = selected.includes(manager.id);

        return (
          <button
            key={manager.id}
            type="button"
            data-testid={`chip-${manager.id}`}
            aria-pressed={active}
            onClick={() => onToggle(manager.id)}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-chip font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${appearance(active)}`}
          >
            {manager.name}
            <Badge tone="count" decorative>
              {counts[manager.id] ?? 0}
            </Badge>
          </button>
        );
      })}
    </div>
  );
}

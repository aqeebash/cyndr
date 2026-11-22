import { Star } from 'lucide-react';
import type { Manager } from '../data/types';
import type { FavoriteEntry } from '../lib/favorites';
import type { TaskView } from '../lib/selectTasks';
import { sortVariants } from '../search/ranking';
import { CommandText } from './CommandText';
import { CopyButton } from './CopyButton';
import { FavoriteButton } from './FavoriteButton';
import { ManagerMonogram } from './ManagerMonogram';

interface FavoritesPanelProps {
  entries: FavoriteEntry[];
  results: TaskView[];
  managers: Manager[];
  onToggle: (key: string) => void;
}

export function FavoritesPanel({
  entries,
  results,
  managers,
  onToggle,
}: FavoritesPanelProps) {
  const taskCount = entries.filter((entry) => entry.kind === 'task').length;
  const commandCount = entries.length - taskCount;

  return (
    <div
      id="favorites-panel"
      aria-labelledby="favorites-panel-heading"
      className="min-w-0 max-w-full overflow-hidden rounded-card border border-line bg-card p-4"
    >
      <div className="flex items-center gap-2">
        <Star size={18} strokeWidth={1.75} aria-hidden="true" className="text-accent-ink" />
        <h2 id="favorites-panel-heading" className="text-card-title font-semibold text-ink">
          Favorites
        </h2>
        <span className="rounded-full bg-card px-2 py-0.5 text-count text-ink-2">
          {entries.length}
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="mt-4 text-body leading-relaxed text-ink-2">
          Star a command to keep it close at hand.
        </p>
      ) : (
        <>
          <p className="mt-3 text-body text-ink-2">
            {taskCount} {taskCount === 1 ? 'task' : 'tasks'} · {commandCount}{' '}
            {commandCount === 1 ? 'command' : 'commands'}
          </p>
          <ul className="mt-3 max-h-[45vh] min-h-0 space-y-2 overflow-y-auto pr-1">
            {entries.map((entry) => {
              const view =
                entry.kind === 'task'
                  ? results.find((candidate) => candidate.id === entry.task.id)
                  : undefined;
              const variant =
                entry.kind === 'command'
                  ? entry.variant
                  : (view?.variants[0] ??
                    sortVariants(entry.task.variants, managers)[0]);
              const manager = managers.find((candidate) => candidate.id === variant?.manager);
              const name = manager?.name ?? variant?.manager ?? '';

              if (!variant) return null;

              return (
                <li key={entry.key} className="min-w-0 rounded-row border border-line bg-card p-3">
                  <p className="truncate text-section-label text-ink-2" title={entry.task.title}>
                    {entry.task.title}
                  </p>
                  <div className="mt-2 flex min-w-0 items-center gap-2">
                    <ManagerMonogram manager={manager} managerId={variant.manager} />
                    <code
                      className="wrap-command block min-w-0 flex-1 overflow-hidden font-mono text-command text-ink"
                      title={variant.command}
                    >
                      <CommandText text={variant.command} />
                    </code>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <CopyButton
                      command={variant.command}
                      label={`Copy ${name} command`}
                      testId={`fav-copy-${entry.kind}-${entry.key}`}
                    />
                    <FavoriteButton
                      active
                      subject={
                        entry.kind === 'task'
                          ? `task ${entry.task.title}`
                          : `${name} command for ${entry.task.title}`
                      }
                      onToggle={() => onToggle(entry.key)}
                      testId={`fav-remove-${entry.key}`}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

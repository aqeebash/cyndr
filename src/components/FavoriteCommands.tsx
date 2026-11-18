import type { Manager, Task, Variant } from '../data/types';
import { VariantRow } from './VariantRow';
import { FavoriteButton } from './FavoriteButton';

export interface FavoriteCommandEntry {
  key: string;
  task: Task;
  variant: Variant;
  manager?: Manager;
}

interface FavoriteCommandsProps {
  entries: FavoriteCommandEntry[];
  onToggle: (key: string) => void;
}

export function FavoriteCommands({ entries, onToggle }: FavoriteCommandsProps) {
  if (entries.length === 0) return null;

  return (
    <div className="mt-4">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        Favorite commands
      </h3>
      <div className="grid gap-2 lg:grid-cols-2">
        {entries.map((entry) => {
          const name = entry.manager?.name ?? entry.variant.manager;

          return (
            <div
              key={entry.key}
              className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {entry.task.title}
                </p>
                <FavoriteButton
                  active
                  subject={`${name} command for ${entry.task.title}`}
                  onToggle={() => onToggle(entry.key)}
                />
              </div>
              <VariantRow variant={entry.variant} manager={entry.manager} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

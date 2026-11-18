import { Star } from 'lucide-react';
import type { Task } from '../data/types';
import type { FavoriteCommandEntry } from './FavoriteCommands';
import { CopyButton } from './CopyButton';
import { FavoriteButton } from './FavoriteButton';
import { ManagerMonogram } from './ManagerMonogram';

interface FavoritesPanelProps {
  entries: FavoriteCommandEntry[];
  favoriteTasks: Task[];
  onToggle: (key: string) => void;
}

export function FavoritesPanel({ entries, favoriteTasks, onToggle }: FavoritesPanelProps) {
  return (
    <div
      id="favorites-panel"
      aria-labelledby="favorites-panel-heading"
      className="sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto rounded-panel bg-panel p-5"
    >
      <div className="flex items-center gap-2">
        <Star size={18} strokeWidth={1.75} aria-hidden="true" className="text-accent-ink" />
        <h2 id="favorites-panel-heading" className="text-card-title font-semibold text-ink">
          Favorites
        </h2>
      </div>

      {favoriteTasks.length > 0 && (
        <p className="mt-3 text-body text-ink-2">
          {favoriteTasks.length} starred {favoriteTasks.length === 1 ? 'task' : 'tasks'}
        </p>
      )}

      {entries.length === 0 ? (
        <p className="mt-4 text-body leading-relaxed text-ink-2">
          Star a command to keep it close at hand.
        </p>
      ) : (
        <>
          <h3 className="mt-5 text-section-label font-semibold text-ink-2">Favorite commands</h3>
          <ul className="mt-2 space-y-2">
            {entries.map((entry) => {
              const name = entry.manager?.name ?? entry.variant.manager;

              return (
                <li key={entry.key} className="rounded-row border border-line bg-card p-3">
                  <p className="truncate text-count text-ink-2">{entry.task.title}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <ManagerMonogram manager={entry.manager} managerId={entry.variant.manager} />
                    <code className="min-w-0 flex-1 truncate font-mono text-command text-ink">
                      {entry.variant.command}
                    </code>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <CopyButton
                      command={entry.variant.command}
                      label={`Copy ${name} command`}
                    />
                    <FavoriteButton
                      active
                      subject={`${name} command for ${entry.task.title}`}
                      onToggle={() => onToggle(entry.key)}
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

import { useMemo } from 'react';
import type { Manager, Task } from '../data/types';
import { commandFavoriteKey } from '../lib/preferences';
import { sortVariants } from '../search/ranking';
import { FavoriteButton } from './FavoriteButton';
import { VariantRow } from './VariantRow';

interface TaskCardProps {
  task: Task;
  managers: Manager[];
  preferredManagers?: string[];
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
  favoriteCommands?: string[];
  onToggleCommandFavorite?: (key: string) => void;
  hideUnverified?: boolean;
}

const NO_PREFERRED_MANAGERS: string[] = [];
const NO_FAVORITES: string[] = [];

export function TaskCard({
  task,
  managers,
  preferredManagers = NO_PREFERRED_MANAGERS,
  isFavorite = false,
  onToggleFavorite,
  favoriteCommands = NO_FAVORITES,
  onToggleCommandFavorite,
  hideUnverified = false,
}: TaskCardProps) {
  const managerById = useMemo(
    () => new Map(managers.map((manager) => [manager.id, manager])),
    [managers],
  );
  const variants = useMemo(
    () => sortVariants(task.variants, managers, preferredManagers),
    [task.variants, managers, preferredManagers],
  );

  return (
    <article className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-2 px-4 pt-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            {task.title}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{task.description}</p>
        </div>
        <div className="flex items-center gap-2">
          {!task.verified && !hideUnverified && (
            <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[11px] text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Unverified
            </span>
          )}
          {onToggleFavorite && (
            <FavoriteButton
              active={isFavorite}
              subject={`task ${task.title}`}
              onToggle={() => onToggleFavorite(task.id)}
            />
          )}
        </div>
      </div>

      <p className="px-4 pt-2 text-xs text-slate-500 dark:text-slate-400">
        Variants ordered by typical speed
      </p>

      <div className="px-4 pb-3 pt-1">
        {variants.map((variant, index) => {
          const key = commandFavoriteKey(task.id, variant.manager);

          return (
            <VariantRow
              key={`${variant.manager}-${index}`}
              variant={variant}
              manager={managerById.get(variant.manager)}
              favoriteKey={onToggleCommandFavorite ? key : undefined}
              isFavorite={favoriteCommands.includes(key)}
              onToggleFavorite={onToggleCommandFavorite}
              favoriteSubject={`${managerById.get(variant.manager)?.name ?? variant.manager} command for ${task.title}`}
            />
          );
        })}
      </div>
    </article>
  );
}

import { useMemo } from 'react';
import { categories } from '../data';
import type { Manager, Task, Variant } from '../data/types';
import { categoryIconElement } from '../lib/categoryIcons';
import { commandFavoriteKey } from '../lib/favorites';
import { sortVariants } from '../search/ranking';
import { Badge } from './Badge';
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
  /** Pre-filtered, already sorted variants from selectTasks. */
  variants?: Variant[];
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
  variants: selectedVariants,
}: TaskCardProps) {
  const managerById = useMemo(
    () => new Map(managers.map((manager) => [manager.id, manager])),
    [managers],
  );
  const variants = useMemo(
    () => selectedVariants ?? sortVariants(task.variants, managers, preferredManagers),
    [selectedVariants, task.variants, managers, preferredManagers],
  );
  const category = categories.find((candidate) => candidate.id === task.category);
  return (
    <article data-testid="task-card" className="rounded-card border border-line bg-card p-5 shadow-card transition-colors duration-150 hover:border-ink-3">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-panel px-2.5 py-1 text-count font-medium text-ink-2">
          {categoryIconElement(category?.icon ?? '', 14)}
          {category?.name ?? task.category}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          {!task.verified && !hideUnverified && <Badge tone="dashed">Unverified</Badge>}
          {onToggleFavorite && (
            <FavoriteButton
              active={isFavorite}
              subject={`task ${task.title}`}
              onToggle={() => onToggleFavorite(task.id)}
              testId={`star-task-${task.id}`}
            />
          )}
        </div>
      </div>

      <h2 className="mt-3 text-card-title font-semibold text-ink">{task.title}</h2>
      <p className="mt-1 line-clamp-2 text-body font-medium text-ink-2">{task.description}</p>
      <p className="mt-3 text-count text-ink-2">Variants ordered by typical speed</p>

      <div className="mt-3 flex flex-col gap-2">
        {variants.map((variant, index) => {
          const key = commandFavoriteKey(task.id, variant.manager);
          const manager = managerById.get(variant.manager);

          return (
            <VariantRow
              key={`${variant.manager}-${index}`}
              variant={variant}
              manager={manager}
              isFastest={index === 0}
              favoriteKey={onToggleCommandFavorite ? key : undefined}
              isFavorite={favoriteCommands.includes(key)}
              onToggleFavorite={onToggleCommandFavorite}
              favoriteSubject={`${manager?.name ?? variant.manager} command for ${task.title}`}
              copyTestId={`copy-${task.id}-${variant.manager}`}
            />
          );
        })}
      </div>
    </article>
  );
}

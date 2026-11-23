import { Info } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { categories } from '../data';
import type { Manager, PackOrdering, Task, Variant } from '../data/types';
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
  ordering?: PackOrdering;
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
  favoriteCommands?: string[];
  onToggleCommandFavorite?: (key: string) => void;
  onOpenDetails?: (id: string) => void;
  /** Pre-filtered, already sorted variants from selectTasks. */
  variants?: Variant[];
}

const NO_PREFERRED_MANAGERS: string[] = [];
const NO_FAVORITES: string[] = [];

export function TaskCard({
  task,
  managers,
  preferredManagers = NO_PREFERRED_MANAGERS,
  ordering = 'speed',
  isFavorite = false,
  onToggleFavorite,
  favoriteCommands = NO_FAVORITES,
  onToggleCommandFavorite,
  onOpenDetails,
  variants: selectedVariants,
}: TaskCardProps) {
  const managerById = useMemo(
    () => new Map(managers.map((manager) => [manager.id, manager])),
    [managers],
  );
  const variants = useMemo(
    () =>
      selectedVariants ??
      sortVariants(task.variants, managers, preferredManagers, ordering),
    [selectedVariants, task.variants, managers, preferredManagers, ordering],
  );
  const category = categories.find((candidate) => candidate.id === task.category);
  const categoryName = category?.name ?? task.category;
  const [expandedCard, setExpandedCard] = useState(false);
  const variantsId = useId();
  const compactLimit = 2;
  const visibleVariants = expandedCard ? variants : variants.slice(0, compactLimit);
  const hasMore = variants.length > compactLimit;
  const hiddenCount = Math.max(0, variants.length - visibleVariants.length);

  return (
    <article
      data-testid="task-card"
      className={`task-card rounded-card border border-line bg-card p-4 shadow-card ${
        expandedCard ? 'task-card--expanded' : ''
      }`}
    >
      <div className="task-card__header min-w-0">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span
            className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-panel px-2.5 py-1 text-section-label font-medium text-ink-2"
            title={categoryName}
          >
            {categoryIconElement(category?.icon, 14)}
            <span className="min-w-0 truncate">{categoryName}</span>
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            {onOpenDetails && (
              <button
                type="button"
                data-testid={`details-task-${task.id}`}
                aria-label={`Details for ${task.title}`}
                title="View command details"
                onClick={() => onOpenDetails(task.id)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-card text-ink-2 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <Info size={15} strokeWidth={1.75} aria-hidden="true" />
              </button>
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
        </div>

        <div className="mt-2 flex min-w-0 items-center gap-2">
          <h2 className="task-card__title text-card-title font-semibold text-ink" title={task.title}>
            {task.title}
          </h2>
          {task.verified ? (
            <Badge tone="accent" title={task.verifiedOn ? `Verified on ${task.verifiedOn}` : 'Verified'}>
              Verified
            </Badge>
          ) : (
            <Badge tone="dashed" title="unverified — check the official docs">
              unverified — check the official docs
            </Badge>
          )}
        </div>

        <p className="mt-1 line-clamp-3 text-body text-ink-2" title={task.description}>
          {task.description}
        </p>
      </div>

      <div id={variantsId} className="task-card__variants flex min-w-0 flex-col gap-2">
        {visibleVariants.map((variant, index) => {
          const key = commandFavoriteKey(task.id, variant.manager);

          return (
            <VariantRow
              key={`${variant.manager}-${index}`}
              variant={variant}
              manager={managerById.get(variant.manager)}
              isFastest={ordering === 'speed' && index === 0}
              favoriteKey={onToggleCommandFavorite ? key : undefined}
              isFavorite={favoriteCommands.includes(key)}
              onToggleFavorite={onToggleCommandFavorite}
              favoriteSubject={`${managerById.get(variant.manager)?.name ?? variant.manager} command for ${task.title}`}
              copyTestId={`copy-${task.id}-${variant.manager}`}
              wrap={expandedCard}
              compact={!expandedCard}
            />
          );
        })}
        {hasMore && (
          <button
            type="button"
            data-testid={`show-variants-${task.id}`}
            aria-expanded={expandedCard}
            aria-controls={variantsId}
            title={expandedCard ? 'Show fewer variants' : `Show ${hiddenCount} more variants`}
            onClick={() => setExpandedCard((current) => !current)}
            className="flex h-9 w-full shrink-0 items-center justify-center rounded-full border border-line bg-panel px-3 text-chip font-medium text-ink-2 transition-colors duration-150 hover:bg-card hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {expandedCard ? 'Show fewer variants' : `Show ${hiddenCount} more variants`}
          </button>
        )}
      </div>
    </article>
  );
}

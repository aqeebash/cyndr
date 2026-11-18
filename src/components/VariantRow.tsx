import type { Manager, Variant } from '../data/types';
import { CopyButton } from './CopyButton';
import { FavoriteButton } from './FavoriteButton';

interface VariantRowProps {
  variant: Variant;
  manager?: Manager;
  favoriteKey?: string;
  isFavorite?: boolean;
  onToggleFavorite?: (key: string) => void;
  favoriteSubject?: string;
}

export function VariantRow({
  variant,
  manager,
  favoriteKey,
  isFavorite = false,
  onToggleFavorite,
  favoriteSubject,
}: VariantRowProps) {
  const managerName = manager?.name ?? variant.manager;

  return (
    <div className="flex flex-col gap-2 border-t border-slate-200 py-3 first:border-t-0 dark:border-slate-800 sm:flex-row sm:items-start sm:gap-4">
      <span className="w-28 shrink-0 rounded-md bg-slate-100 px-2 py-1 text-center text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
        {managerName}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <code className="min-w-0 flex-1 break-all rounded-md bg-slate-50 px-2 py-1 font-mono text-sm text-slate-900 dark:bg-slate-800/60 dark:text-slate-100">
            {variant.command}
          </code>
          <CopyButton command={variant.command} label={`Copy ${managerName} command`} />
          {favoriteKey && onToggleFavorite && (
            <FavoriteButton
              active={isFavorite}
              subject={favoriteSubject ?? `${managerName} command`}
              onToggle={() => onToggleFavorite(favoriteKey)}
            />
          )}
        </div>

        {variant.note && (
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{variant.note}</p>
        )}

        {(variant.minVersion || variant.caveat) && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {variant.minVersion && (
              <span className="rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-800 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-200">
                Min {variant.minVersion}
              </span>
            )}
            {variant.caveat && (
              <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
                Caveat: {variant.caveat}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

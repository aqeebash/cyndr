import { AlertTriangle, Zap } from 'lucide-react';
import type { Manager, Variant } from '../data/types';
import { Badge } from './Badge';
import { CopyButton } from './CopyButton';
import { FavoriteButton } from './FavoriteButton';
import { ManagerMonogram } from './ManagerMonogram';

interface VariantRowProps {
  variant: Variant;
  manager?: Manager;
  isFastest?: boolean;
  favoriteKey?: string;
  isFavorite?: boolean;
  onToggleFavorite?: (key: string) => void;
  favoriteSubject?: string;
  copyTestId?: string;
}

export function VariantRow({
  variant,
  manager,
  isFastest = false,
  favoriteKey,
  isFavorite = false,
  onToggleFavorite,
  favoriteSubject,
  copyTestId,
}: VariantRowProps) {
  const managerName = manager?.name ?? variant.manager;
  const speedRank = variant.speedRank ?? manager?.speedRank ?? 9;
  const filledDots = Math.max(1, 5 - Math.min(4, speedRank));

  return (
    <div
      className={`flex flex-col gap-3 rounded-row bg-panel p-3 sm:flex-row sm:items-start sm:gap-4 ${
        isFastest ? 'border-l-2 border-accent pl-4' : ''
      }`}
    >
      <div className="flex shrink-0 items-center gap-2 sm:w-28">
        <ManagerMonogram manager={manager} managerId={variant.manager} />
        <span className="sr-only">{managerName}</span>
        {isFastest && (
          <Badge tone="accent">
            <Zap size={12} strokeWidth={2} fill="currentColor" aria-hidden="true" />
            Fastest
          </Badge>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <code className="block overflow-x-auto whitespace-pre-wrap break-words font-mono text-command text-ink">
          {variant.command}
        </code>

        {variant.note && <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-ink-2">{variant.note}</p>}

        {(variant.minVersion || variant.caveat) && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {variant.minVersion && <Badge tone="neutral">v{variant.minVersion}+</Badge>}
            {variant.caveat && (
              <Badge tone="warn" title={variant.caveat}>
                <AlertTriangle size={12} strokeWidth={2} aria-hidden="true" />
                Caveat
                <span className="sr-only">{variant.caveat}</span>
              </Badge>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
        <CopyButton
          command={variant.command}
          label={`Copy ${managerName} command`}
          variant={isFastest ? 'solid' : 'quiet'}
          testId={copyTestId}
        />
        {favoriteKey && onToggleFavorite && (
          <FavoriteButton
            active={isFavorite}
            subject={favoriteSubject ?? `${managerName} command`}
            onToggle={() => onToggleFavorite(favoriteKey)}
            testId={favoriteKey ? `star-cmd-${favoriteKey.replace(':', '-')}` : undefined}
          />
        )}
        {!isFastest && (
          <span
            role="img"
            aria-label={`Typical speed: ${managerName}, rank ${speedRank}`}
            className="hidden items-center gap-1 panel:flex"
          >
            {[0, 1, 2, 3].map((dot) => (
              <span
                key={dot}
                aria-hidden="true"
                className={`h-1 w-1 rounded-full ${dot < filledDots ? 'bg-accent' : 'bg-ink-3'}`}
              />
            ))}
          </span>
        )}
      </div>
    </div>
  );
}

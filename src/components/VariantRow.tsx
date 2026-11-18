import { AlertTriangle, Zap } from 'lucide-react';
import type { Manager, Variant } from '../data/types';
import { Badge } from './Badge';
import { CopyButton } from './CopyButton';
import { FavoriteButton } from './FavoriteButton';
import { ManagerMonogram } from './ManagerMonogram';
import { SpeedMeter } from './SpeedMeter';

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
  const commandKey = favoriteKey?.startsWith('cmd:') ? favoriteKey.slice(4) : favoriteKey;

  return (
    <div
      className={`flex min-w-0 flex-col gap-3 rounded-row border p-3 sm:p-4 ${
        isFastest ? 'border-accent/40 bg-accent-soft/40' : 'border-line bg-panel'
      }`}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <ManagerMonogram manager={manager} managerId={variant.manager} />
        <span className="min-w-0 truncate text-body font-semibold text-ink">{managerName}</span>
        {isFastest && (
          <Badge tone="accent">
            <Zap size={12} strokeWidth={2} fill="currentColor" aria-hidden="true" />
            Fastest
          </Badge>
        )}
        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <SpeedMeter rank={speedRank} />
          {favoriteKey && onToggleFavorite && (
            <FavoriteButton
              active={isFavorite}
              subject={favoriteSubject ?? `${managerName} command`}
              onToggle={() => onToggleFavorite(favoriteKey)}
              testId={commandKey ? `star-cmd-${commandKey.replace(':', '-')}` : undefined}
            />
          )}
        </div>
      </div>

      <div className="flex min-w-0 items-center gap-2">
        <code className="min-w-0 flex-1 whitespace-pre-wrap break-words rounded-xl border border-line bg-bg px-3 py-2.5 font-mono text-command text-ink">
          {variant.command}
        </code>
        <CopyButton
          command={variant.command}
          label={`Copy ${managerName} command`}
          variant={isFastest ? 'solid' : 'quiet'}
          testId={copyTestId}
        />
      </div>

      {variant.note && <p className="text-body leading-relaxed text-ink-2">{variant.note}</p>}

      {(variant.minVersion || variant.caveat) && (
        <div className="flex flex-wrap items-start gap-2">
          {variant.minVersion && <Badge tone="neutral">v{variant.minVersion}+</Badge>}
          {variant.caveat && (
            <Badge tone="warn" className="max-w-full whitespace-normal text-left">
              <AlertTriangle size={12} strokeWidth={2} aria-hidden="true" />
              {variant.caveat}
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}

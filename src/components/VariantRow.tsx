import { AlertTriangle, ChevronDown, Zap } from 'lucide-react';
import { useId, useState } from 'react';
import type { Manager, Variant } from '../data/types';
import { Badge } from './Badge';
import { CommandText } from './CommandText';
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
  /** Expanded list rows and expanded cards wrap their commands. */
  wrap?: boolean;
  /** Compact cards clamp detail lines to one row. */
  compact?: boolean;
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
  wrap = false,
  compact = false,
}: VariantRowProps) {
  const [expanded, setExpanded] = useState(false);
  const commandId = useId();
  const managerName = manager?.name ?? variant.manager;
  const speedRank = variant.speedRank ?? manager?.speedRank ?? 9;
  const commandKey = favoriteKey?.startsWith('cmd:') ? favoriteKey.slice(4) : favoriteKey;
  const showWrapped = wrap || expanded;
  const detailClamp = compact ? 'line-clamp-1' : '';

  return (
    <div
      className={`variant-row min-w-0 max-w-full rounded-row border border-line ${
        isFastest ? 'variant-row--fastest' : 'bg-panel'
      }`}
    >
      <div className="variant-row__header">
        <div className="variant-row__manager">
          <ManagerMonogram manager={manager} managerId={variant.manager} />
          <span className="variant-row__manager-name text-body font-semibold text-ink" title={managerName}>
            {managerName}
          </span>
        </div>

        {isFastest && (
          <Badge tone="accent">
            <Zap size={12} strokeWidth={2} fill="currentColor" aria-hidden="true" />
            Fastest
          </Badge>
        )}
        <SpeedMeter rank={speedRank} />

        <div className="variant-row__spacer" />

        <div className="variant-row__actions">
          {!wrap && (
            <button
              type="button"
              data-testid={`command-expand-${variant.manager}`}
              aria-label={expanded ? 'Collapse command' : 'Expand command'}
              aria-expanded={expanded}
              aria-controls={commandId}
              title={expanded ? 'Collapse command' : 'Expand command'}
              onClick={() => setExpanded((current) => !current)}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-2 transition-colors duration-150 hover:bg-card hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                expanded ? 'rotate-180' : ''
              }`}
            >
              <ChevronDown size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
          {favoriteKey && onToggleFavorite && (
            <FavoriteButton
              active={isFavorite}
              subject={favoriteSubject ?? `${managerName} command`}
              onToggle={() => onToggleFavorite(favoriteKey)}
              testId={commandKey ? `star-cmd-${commandKey.replace(':', '-')}` : undefined}
            />
          )}
          <CopyButton
            command={variant.command}
            label={`Copy ${managerName} command`}
            variant={isFastest ? 'solid' : 'quiet'}
            testId={copyTestId}
          />
        </div>
      </div>

      <code
        id={commandId}
        className={`variant-row__command block min-w-0 max-w-full overflow-hidden border border-line bg-bg font-mono text-command text-ink ${
          showWrapped
            ? 'variant-row__command--wrap whitespace-pre-wrap break-words'
            : 'variant-row__command--compact text-ellipsis whitespace-nowrap'
        }`}
        title={variant.command}
      >
        <CommandText text={variant.command} />
      </code>

      {(variant.note || variant.minVersion || variant.caveat) && (
        <div className="variant-row__details flex min-w-0 flex-col gap-2">
          {variant.note && (
            <p className={`text-body leading-relaxed text-ink-2 ${detailClamp}`} title={variant.note}>
              {variant.note}
            </p>
          )}
          {variant.minVersion && (
            <p
              className={`text-body font-medium text-ink-2 ${detailClamp}`}
              title={`Requires ≥ ${variant.minVersion}`}
            >
              Requires ≥ {variant.minVersion}
            </p>
          )}
          {variant.caveat && (
            <p className="flex items-start gap-1.5 text-body leading-relaxed text-warn" title={variant.caveat}>
              <AlertTriangle
                size={14}
                strokeWidth={2}
                aria-hidden="true"
                className="mt-0.5 shrink-0"
              />
              <span className={`min-w-0 ${detailClamp}`}>{variant.caveat}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

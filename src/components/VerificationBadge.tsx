import { ShieldCheck } from 'lucide-react';
import { useId, useState } from 'react';
import type { VerificationInfo } from '../data/types';
import { describeVerification, verificationFor } from '../lib/verification';
import { Badge } from './Badge';

interface VerificationBadgeProps {
  verification?: VerificationInfo;
  legacyVerified?: boolean;
  legacyVerifiedOn?: string;
  compact?: boolean;
  testId?: string;
}

const tone = {
  neutral: 'neutral',
  accent: 'accent',
  warn: 'warn',
  dashed: 'dashed',
} as const;

/** One-line status with an optional, keyboard-reachable proof panel. */
export function VerificationBadge({
  verification,
  legacyVerified,
  legacyVerifiedOn,
  compact = false,
  testId,
}: VerificationBadgeProps) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const view = describeVerification(
    verificationFor(verification, legacyVerified, legacyVerifiedOn),
  );

  return (
    <div className="min-w-0">
      <button
        type="button"
        data-testid={testId}
        aria-expanded={compact ? undefined : open}
        aria-controls={compact ? undefined : detailsId}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex max-w-full items-center rounded-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <Badge tone={tone[view.tone]} title={view.explanation}>
          <ShieldCheck size={12} strokeWidth={1.75} aria-hidden="true" />
          <span className="truncate">{view.label}</span>
          {!compact && <span aria-hidden="true">{open ? ' −' : ' +'}</span>}
        </Badge>
      </button>

      {!compact && open && (
        <div
          id={detailsId}
          className="mt-3 rounded-row border border-line bg-panel p-3 text-body text-ink-2"
        >
          <p>{view.explanation}</p>
          <dl className="mt-3 grid min-w-0 gap-2">
            {view.rows.map((row) => (
              <div key={`${row.label}-${row.value}`} className="min-w-0">
                <dt className="text-count font-semibold uppercase tracking-wide text-ink-3">
                  {row.label}
                </dt>
                <dd className="mt-0.5 break-words text-body text-ink">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}

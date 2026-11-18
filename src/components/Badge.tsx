import type { ReactNode } from 'react';

type BadgeTone = 'neutral' | 'accent' | 'warn' | 'dashed' | 'count';

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  title?: string;
  decorative?: boolean;
  className?: string;
}

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-panel text-ink-2',
  accent: 'bg-accent-soft text-accent-ink',
  warn: 'bg-warn-soft text-warn',
  dashed: 'border border-dashed border-ink-2 text-ink-2',
  count: 'bg-card/80 text-current',
};

export function Badge({
  children,
  tone = 'neutral',
  title,
  decorative = false,
  className = '',
}: BadgeProps) {
  return (
    <span
      title={title}
      aria-hidden={decorative || undefined}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-count font-semibold ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

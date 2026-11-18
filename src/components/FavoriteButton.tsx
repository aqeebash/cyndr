import { Star } from 'lucide-react';

interface FavoriteButtonProps {
  active: boolean;
  subject: string;
  onToggle: () => void;
  testId?: string;
}

export function FavoriteButton({ active, subject, onToggle, testId }: FavoriteButtonProps) {
  const label = active ? `Remove ${subject} from favorites` : `Add ${subject} to favorites`;

  return (
    <button
      type="button"
      data-testid={testId}
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={onToggle}
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
        active ? 'text-accent-ink hover:bg-accent-soft' : 'text-ink-2 hover:bg-card hover:text-ink'
      }`}
    >
      <Star size={18} strokeWidth={1.75} aria-hidden="true" fill={active ? 'currentColor' : 'none'} />
    </button>
  );
}

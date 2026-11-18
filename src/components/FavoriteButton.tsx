import { Star } from 'lucide-react';

interface FavoriteButtonProps {
  active: boolean;
  subject: string;
  onToggle: () => void;
}

export function FavoriteButton({ active, subject, onToggle }: FavoriteButtonProps) {
  const label = active ? `Remove ${subject} from favorites` : `Add ${subject} to favorites`;

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={onToggle}
      className={`inline-flex shrink-0 items-center rounded-md p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
        active
          ? 'text-amber-500 hover:text-amber-600'
          : 'text-slate-400 hover:text-amber-500 dark:text-slate-500'
      }`}
    >
      <Star size={16} aria-hidden="true" fill={active ? 'currentColor' : 'none'} />
    </button>
  );
}

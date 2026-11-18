import { SearchX } from 'lucide-react';

interface EmptyStateProps {
  onClear: () => void;
  title?: string;
  message?: string;
}

const DEFAULT_TITLE = 'No matching tasks';

export function EmptyState({
  onClear,
  title = DEFAULT_TITLE,
  message = 'Try a task like frozen lockfile or clear cache.',
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-card border border-line bg-card px-6 py-14 text-center shadow-card">
      <SearchX size={32} strokeWidth={1.75} aria-hidden="true" className="text-ink-3" />
      <h2 className="mt-4 text-card-title font-semibold text-ink">
        {title === DEFAULT_TITLE ? (
          <>
            No matching commands
            <span className="sr-only">{DEFAULT_TITLE}</span>
          </>
        ) : (
          title
        )}
      </h2>
      <p className="mt-1.5 max-w-sm text-body text-ink-2">{message}</p>
      <button
        type="button"
        onClick={onClear}
        className="mt-5 inline-flex h-11 items-center rounded-full border border-line px-5 text-chip font-medium text-ink transition-colors duration-150 hover:bg-panel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink panel:h-10"
      >
        <span className="sr-only">Clear filters</span>
        Clear search
      </button>
    </div>
  );
}

import { SearchX } from 'lucide-react';

interface EmptyStateProps {
  onClear: () => void;
  title?: string;
  message?: string;
}

export function EmptyState({
  onClear,
  title = 'No matching tasks',
  message = 'Try another search term or clear your filters.',
}: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
      <SearchX size={28} aria-hidden="true" className="mx-auto text-slate-400" />
      <h2 className="mt-3 text-base font-semibold text-slate-800 dark:text-slate-100">{title}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{message}</p>
      <button
        type="button"
        onClick={onClear}
        className="mt-4 rounded-md bg-sky-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
      >
        Clear filters
      </button>
    </div>
  );
}

import { Pencil, Trash2 } from 'lucide-react';
import type { Snippet } from '../lib/snippets';
import { CopyButton } from './CopyButton';

interface SnippetCardProps {
  snippet: Snippet;
  onEdit: () => void;
  onDelete: () => void;
}

export function SnippetCard({ snippet, onEdit, onDelete }: SnippetCardProps) {
  return (
    <article className="rounded-xl border border-violet-200 bg-violet-50/40 shadow-sm dark:border-violet-900 dark:bg-violet-950/30">
      <div className="flex flex-wrap items-start justify-between gap-2 px-4 pt-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {snippet.title}
            </h2>
            <span className="rounded border border-violet-300 bg-violet-100 px-1.5 py-0.5 text-[11px] font-medium text-violet-800 dark:border-violet-800 dark:bg-violet-900 dark:text-violet-100">
              User-made
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">My commands</p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={`Edit ${snippet.title}`}
            title={`Edit ${snippet.title}`}
            onClick={onEdit}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Pencil size={13} aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            aria-label={`Delete ${snippet.title}`}
            title={`Delete ${snippet.title}`}
            onClick={onDelete}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Trash2 size={13} aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>

      <div className="px-4 pb-3 pt-3">
        <div className="flex items-start gap-2">
          <code className="min-w-0 flex-1 break-all rounded-md bg-white px-2 py-1 font-mono text-sm text-slate-900 dark:bg-slate-800/60 dark:text-slate-100">
            {snippet.command}
          </code>
          <CopyButton command={snippet.command} label={`Copy ${snippet.title} command`} />
        </div>

        {snippet.note && (
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{snippet.note}</p>
        )}

        {snippet.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Tags">
            {snippet.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-800 dark:bg-violet-900 dark:text-violet-100"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

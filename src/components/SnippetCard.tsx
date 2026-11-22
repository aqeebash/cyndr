import { Pencil, Trash2 } from 'lucide-react';
import { MY_COMMANDS_CATEGORY, type Snippet } from '../lib/snippets';
import { Badge } from './Badge';
import { CommandText } from './CommandText';
import { CopyButton } from './CopyButton';

interface SnippetCardProps {
  snippet: Snippet;
  onEdit: () => void;
  onDelete: () => void;
}

const actionClass =
  'inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-chip font-medium text-ink-2 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

export function SnippetCard({ snippet, onEdit, onDelete }: SnippetCardProps) {
  return (
    <article className="min-w-0 max-w-full overflow-hidden rounded-card border border-line bg-card p-5 shadow-card">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-card-title font-semibold text-ink">{snippet.title}</h2>
            <Badge tone="accent">Yours</Badge>
          </div>
          <p className="mt-1 text-body text-ink-2">{MY_COMMANDS_CATEGORY.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid={`snippet-edit-${snippet.id}`}
            aria-label={`Edit ${snippet.title}`}
            title={`Edit ${snippet.title}`}
            onClick={onEdit}
            className={actionClass}
          >
            <Pencil size={15} strokeWidth={1.75} aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            data-testid={`snippet-delete-${snippet.id}`}
            aria-label={`Delete ${snippet.title}`}
            title={`Delete ${snippet.title}`}
            onClick={onDelete}
            className={actionClass}
          >
            <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>

      <div className="mt-4 flex min-w-0 items-start gap-2">
        <code className="wrap-command block min-w-0 flex-1 overflow-hidden rounded-row bg-panel px-3 py-2 font-mono text-command text-ink" title={snippet.command}>
          <CommandText text={snippet.command} />
        </code>
        <CopyButton command={snippet.command} label={`Copy ${snippet.title} command`} />
      </div>

      {snippet.note && <p className="mt-3 text-body font-medium text-ink-2">{snippet.note}</p>}

      {snippet.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Tags">
          {snippet.tags.map((tag) => (
            <Badge key={tag} tone="neutral">
              {tag}
            </Badge>
          ))}
        </div>
      )}
    </article>
  );
}

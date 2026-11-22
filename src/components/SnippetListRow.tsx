import { ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import type { Snippet } from '../lib/snippets';
import { MY_COMMANDS_CATEGORY } from '../lib/snippets';
import { Badge } from './Badge';
import { CommandText } from './CommandText';
import { CopyButton } from './CopyButton';

interface SnippetListRowProps {
  snippet: Snippet;
  onEdit: () => void;
  onDelete: () => void;
}

const actionClass =
  'inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-chip font-medium text-ink-2 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

export function SnippetListRow({ snippet, onEdit, onDelete }: SnippetListRowProps) {
  const [expanded, setExpanded] = useState(false);
  const rowRef = useRef<HTMLElement>(null);
  const detailsId = useId();

  function toggle(): void {
    setExpanded((current) => !current);
  }

  function handleRowClick(event: MouseEvent<HTMLElement>): void {
    if (event.target instanceof Element && event.target.closest('button')) return;
    toggle();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();

    const rows = [...document.querySelectorAll<HTMLElement>('[data-testid="task-row"], [data-testid="snippet-row"]')];
    const current = rowRef.current ? rows.indexOf(rowRef.current) : -1;
    if (current < 0) return;

    const next = rows[current + (event.key === 'ArrowDown' ? 1 : -1)];
    next?.querySelector<HTMLButtonElement>('[data-testid^="row-toggle-"]')?.focus();
  }

  return (
    <article
      ref={rowRef}
      data-testid="snippet-row"
      onClick={handleRowClick}
      className="list-row w-full max-w-full box-border rounded-row border border-line bg-card px-3 py-2"
    >
      <button
        type="button"
        data-testid={`row-toggle-snippet-${snippet.id}`}
        aria-expanded={expanded}
        aria-controls={detailsId}
        onClick={(event) => {
          event.stopPropagation();
          toggle();
        }}
        onKeyDown={handleKeyDown}
        className="list-row__toggle flex h-9 shrink-0 items-center justify-center rounded-full text-ink-2 transition-colors duration-150 hover:bg-panel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <ChevronRight
          size={18}
          strokeWidth={1.75}
          aria-hidden="true"
          className={`transition-transform duration-150 ${expanded ? 'rotate-90' : ''}`}
        />
      </button>

      <div className="list-row__info min-w-0">
        <div className="flex min-w-0 items-center gap-2">
          <h2
            className="list-row__title min-w-0 truncate text-body font-semibold text-ink"
            title={snippet.title}
          >
            {snippet.title}
          </h2>
          <Badge tone="accent">Yours</Badge>
        </div>
        <p
          className="list-row__description truncate text-section-label text-ink-2"
          title={MY_COMMANDS_CATEGORY.name}
        >
          {MY_COMMANDS_CATEGORY.name}
        </p>
      </div>

      <div className="list-row__command-cell min-w-0">
        <code
          className="list-row__command block min-w-0 overflow-hidden text-ellipsis whitespace-nowrap font-mono text-command text-ink"
          title={snippet.command}
        >
          <CommandText text={snippet.command} />
        </code>
      </div>

      <div className="list-row__actions flex shrink-0 items-center gap-1.5">
        <CopyButton
          command={snippet.command}
          label={`Copy ${snippet.title} command`}
          variant="solid"
          testId={`copy-snippet-${snippet.id}`}
        />
      </div>

      {expanded && (
        <div id={detailsId} className="list-row__details mt-2 border-t border-line pt-3">
          <div className="flex min-w-0 flex-col gap-3">
            <code
              className="wrap-command block min-w-0 max-w-full overflow-hidden rounded-row bg-panel px-3 py-2 font-mono text-command text-ink"
              title={snippet.command}
            >
              <CommandText text={snippet.command} />
            </code>
            {snippet.note && <p className="text-body font-medium text-ink-2">{snippet.note}</p>}
            {snippet.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5" aria-label="Tags">
                {snippet.tags.map((tag) => (
                  <Badge key={tag} tone="neutral">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
            <div className="flex min-w-0 flex-wrap items-center gap-2">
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
        </div>
      )}
    </article>
  );
}

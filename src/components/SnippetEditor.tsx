import { useId, useState, type FormEvent } from 'react';
import type { Snippet, SnippetInput } from '../lib/snippets';

interface SnippetEditorProps {
  snippet?: Snippet;
  onSave: (input: SnippetInput) => void;
  onCancel: () => void;
  onDelete?: () => void;
  saveLabel?: string;
}

const fieldClass =
  'mt-1.5 w-full rounded-row border border-line bg-card px-3 py-2.5 text-body text-ink placeholder:text-ink-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';
const labelClass = 'block text-section-label font-semibold text-ink-2';

export function SnippetEditor({
  snippet,
  onSave,
  onCancel,
  onDelete,
  saveLabel = snippet ? 'Update' : 'Save command',
}: SnippetEditorProps) {
  const fieldId = useId();
  const [title, setTitle] = useState(snippet?.title ?? '');
  const [command, setCommand] = useState(snippet?.command ?? '');
  const [note, setNote] = useState(snippet?.note ?? '');
  const [tags, setTags] = useState(snippet?.tags.join(', ') ?? '');
  const [errors, setErrors] = useState<{ title?: string; command?: string }>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const nextErrors: { title?: string; command?: string } = {};
    if (!title.trim()) nextErrors.title = 'Title is required.';
    if (!command.trim()) nextErrors.command = 'Command is required.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    onSave({
      title: title.trim(),
      command,
      note: note.trim() || undefined,
      tags: tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 grid gap-3">
      <div>
        <label htmlFor={`${fieldId}-title`} className={labelClass}>
          Title
        </label>
        <input
          id={`${fieldId}-title`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          autoFocus
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? `${fieldId}-title-error` : undefined}
          className={fieldClass}
        />
        {errors.title && (
          <p id={`${fieldId}-title-error`} role="alert" className="mt-1 text-section-label font-medium text-warn">
            {errors.title}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${fieldId}-command`} className={labelClass}>
          Command
        </label>
        <textarea
          id={`${fieldId}-command`}
          value={command}
          onChange={(event) => setCommand(event.target.value)}
          rows={3}
          spellCheck={false}
          aria-invalid={Boolean(errors.command)}
          aria-describedby={errors.command ? `${fieldId}-command-error` : undefined}
          className={`${fieldClass} font-mono text-command`}
        />
        {errors.command && (
          <p id={`${fieldId}-command-error`} role="alert" className="mt-1 text-section-label font-medium text-warn">
            {errors.command}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${fieldId}-note`} className={labelClass}>
          Note (optional)
        </label>
        <input
          id={`${fieldId}-note`}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className={fieldClass}
        />
      </div>

      <div>
        <label htmlFor={`${fieldId}-tags`} className={labelClass}>
          Tags (optional, comma separated)
        </label>
        <input
          id={`${fieldId}-tags`}
          value={tags}
          onChange={(event) => setTags(event.target.value)}
          className={fieldClass}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          data-testid="add-save"
          className="h-10 rounded-full bg-ink px-4 text-chip font-semibold text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {saveLabel}
        </button>
        <button
          type="button"
          data-testid="add-cancel"
          onClick={onCancel}
          className="h-10 rounded-full border border-line px-4 text-chip font-medium text-ink-2 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Cancel
        </button>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="h-10 rounded-full border border-warn/40 px-4 text-chip font-medium text-warn transition-colors duration-150 hover:bg-warn-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Delete
          </button>
        )}
      </div>
    </form>
  );
}

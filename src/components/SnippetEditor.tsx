import { useId, useState, type FormEvent } from 'react';
import type { Snippet, SnippetInput } from '../lib/snippets';

interface SnippetEditorProps {
  snippet?: Snippet;
  onSave: (input: SnippetInput) => void;
  onCancel: () => void;
}

const fieldClass =
  'mt-1.5 h-11 w-full rounded-row border border-line bg-card px-3 text-body text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';
const labelClass = 'block text-section-label font-semibold text-ink-2';

export function SnippetEditor({ snippet, onSave, onCancel }: SnippetEditorProps) {
  const fieldId = useId();
  const [title, setTitle] = useState(snippet?.title ?? '');
  const [command, setCommand] = useState(snippet?.command ?? '');
  const [note, setNote] = useState(snippet?.note ?? '');
  const [tags, setTags] = useState(snippet?.tags.join(', ') ?? '');
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    if (!title.trim() || !command.trim()) {
      setError('Title and command are required.');
      return;
    }

    setError(null);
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
    <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label htmlFor={`${fieldId}-title`} className={labelClass}>Title</label>
        <input id={`${fieldId}-title`} value={title} onChange={(event) => setTitle(event.target.value)} autoFocus className={fieldClass} />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor={`${fieldId}-command`} className={labelClass}>Command</label>
        <input
          id={`${fieldId}-command`}
          value={command}
          onChange={(event) => setCommand(event.target.value)}
          spellCheck={false}
          className={`${fieldClass} font-mono text-command`}
        />
      </div>

      <div>
        <label htmlFor={`${fieldId}-note`} className={labelClass}>Note (optional)</label>
        <input id={`${fieldId}-note`} value={note} onChange={(event) => setNote(event.target.value)} className={fieldClass} />
      </div>

      <div>
        <label htmlFor={`${fieldId}-tags`} className={labelClass}>Tags (optional, comma separated)</label>
        <input id={`${fieldId}-tags`} value={tags} onChange={(event) => setTags(event.target.value)} className={fieldClass} />
      </div>

      {error && <p role="alert" className="text-body font-medium text-warn sm:col-span-2">{error}</p>}

      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className="h-11 rounded-full bg-ink px-5 text-body font-semibold text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          {snippet ? 'Save changes' : 'Save command'}
        </button>
        <button type="button" onClick={onCancel} className="h-11 rounded-full border border-line px-5 text-body font-medium text-ink-2 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          Cancel
        </button>
      </div>
    </form>
  );
}

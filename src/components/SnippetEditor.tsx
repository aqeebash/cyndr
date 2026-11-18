import { useId, useState, type FormEvent } from 'react';
import type { Snippet, SnippetInput } from '../lib/snippets';

interface SnippetEditorProps {
  snippet?: Snippet;
  onSave: (input: SnippetInput) => void;
  onCancel: () => void;
}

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
    <form onSubmit={handleSubmit} className="mt-3 grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label
          htmlFor={`${fieldId}-title`}
          className="block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Title
        </label>
        <input
          id={`${fieldId}-title`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          autoFocus
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-50"
        />
      </div>

      <div className="sm:col-span-2">
        <label
          htmlFor={`${fieldId}-command`}
          className="block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Command
        </label>
        <input
          id={`${fieldId}-command`}
          value={command}
          onChange={(event) => setCommand(event.target.value)}
          spellCheck={false}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-50"
        />
      </div>

      <div>
        <label
          htmlFor={`${fieldId}-note`}
          className="block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Note (optional)
        </label>
        <input
          id={`${fieldId}-note`}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-50"
        />
      </div>

      <div>
        <label
          htmlFor={`${fieldId}-tags`}
          className="block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Tags (optional, comma separated)
        </label>
        <input
          id={`${fieldId}-tags`}
          value={tags}
          onChange={(event) => setTags(event.target.value)}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-50"
        />
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-700 dark:text-red-300 sm:col-span-2">
          {error}
        </p>
      )}

      <div className="flex gap-2 sm:col-span-2">
        <button
          type="submit"
          className="rounded-md bg-sky-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          {snippet ? 'Save changes' : 'Save command'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

import { Plus } from 'lucide-react';
import type { BackupExtras, UserData } from '../lib/backup';
import type { EditorState } from '../lib/editor';
import type { Preferences } from '../lib/preferences';
import type { Snippet, SnippetInput } from '../lib/snippets';
import { BackupPanel } from './BackupPanel';
import { PwaControls } from './PwaControls';
import { SnippetEditor } from './SnippetEditor';

interface AddCommandCardProps {
  editor: EditorState;
  openRequest: number;
  onOpen: () => void;
  onCancel: () => void;
  onSave: (input: SnippetInput) => void;
  onDelete: (id: string) => void;
  preferences: Preferences;
  favorites: string[];
  snippets: Snippet[];
  extras?: BackupExtras;
  onImport: (data: UserData) => void;
}

export function AddCommandCard({
  editor,
  openRequest,
  onOpen,
  onCancel,
  onSave,
  onDelete,
  preferences,
  favorites,
  snippets,
  extras,
  onImport,
}: AddCommandCardProps) {
  const expanded = editor !== null;
  const heading = editor?.mode === 'edit' ? 'Edit command' : 'Add command';

  return (
    <section
      id="add-command-card"
      aria-labelledby="add-command-card-heading"
      className="rounded-card border border-line bg-card p-4"
    >
      <h2 id="add-command-card-heading" className="text-card-title font-semibold text-ink">
        {heading}
      </h2>

      {expanded ? (
        <SnippetEditor
          key={`${openRequest}-${editor.mode === 'edit' ? editor.snippet.id : 'new'}`}
          snippet={editor.mode === 'edit' ? editor.snippet : undefined}
          onSave={onSave}
          onCancel={onCancel}
          onDelete={editor.mode === 'edit' ? () => onDelete(editor.snippet.id) : undefined}
        />
      ) : (
        <div className="mt-2">
          <p className="text-body text-ink-2">Save your own commands. Stored on this device only.</p>
          <button
            type="button"
            data-testid="add-open"
            onClick={onOpen}
            className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-chip font-semibold text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            Add command
          </button>
        </div>
      )}

      <div className="mt-4 border-t border-line pt-3">
        <h3 className="text-section-label font-semibold text-ink-2">Backup</h3>
        <div className="mt-2">
          <BackupPanel
            preferences={preferences}
            favorites={favorites}
            snippets={snippets}
            extras={extras}
            onImport={onImport}
          />
        </div>
        <p className="mt-2 text-section-label text-ink-2">
          Includes favorites and your commands.
        </p>
      </div>

      <div className="mt-3 border-t border-line pt-3">
        <PwaControls />
      </div>
    </section>
  );
}

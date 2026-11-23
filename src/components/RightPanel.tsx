import type { Manager } from '../data/types';
import type { BackupExtras, UserData } from '../lib/backup';
import type { EditorState } from '../lib/editor';
import type { FavoriteEntry } from '../lib/favorites';
import type { Preferences } from '../lib/preferences';
import type { TaskView } from '../lib/selectTasks';
import type { Snippet, SnippetInput } from '../lib/snippets';
import { AddCommandCard } from './AddCommandCard';
import { FavoritesPanel } from './FavoritesPanel';

interface RightPanelProps {
  entries: FavoriteEntry[];
  results: TaskView[];
  managers: Manager[];
  onToggleFavorite: (key: string) => void;
  editor: EditorState;
  openRequest: number;
  onOpenEditor: () => void;
  onCancelEditor: () => void;
  onSaveEditor: (input: SnippetInput) => void;
  onDeleteSnippet: (id: string) => void;
  preferences: Preferences;
  favoriteKeys: string[];
  snippets: Snippet[];
  extras?: BackupExtras;
  onImport: (data: UserData) => void;
}

export function RightPanel({
  entries,
  results,
  managers,
  onToggleFavorite,
  editor,
  openRequest,
  onOpenEditor,
  onCancelEditor,
  onSaveEditor,
  onDeleteSnippet,
  preferences,
  favoriteKeys,
  snippets,
  extras,
  onImport,
}: RightPanelProps) {
  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-4 overflow-hidden">
      <FavoritesPanel
        entries={entries}
        results={results}
        managers={managers}
        onToggle={onToggleFavorite}
      />
      <AddCommandCard
        editor={editor}
        openRequest={openRequest}
        onOpen={onOpenEditor}
        onCancel={onCancelEditor}
        onSave={onSaveEditor}
        onDelete={onDeleteSnippet}
        preferences={preferences}
        favorites={favoriteKeys}
        snippets={snippets}
        extras={extras}
        onImport={onImport}
      />
    </div>
  );
}

import { Menu, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackupPanel } from './components/BackupPanel';
import { EmptyState } from './components/EmptyState';
import { FavoriteCommands, type FavoriteCommandEntry } from './components/FavoriteCommands';
import { ManagerFilter } from './components/ManagerFilter';
import { PwaControls } from './components/PwaControls';
import { SearchBar } from './components/SearchBar';
import { Sidebar } from './components/Sidebar';
import { SnippetCard } from './components/SnippetCard';
import { SnippetEditor } from './components/SnippetEditor';
import { SpeedInfo } from './components/SpeedInfo';
import { TaskCard } from './components/TaskCard';
import { ThemeToggle } from './components/ThemeToggle';
import { categories, getManager, getTasksByCategory, managers, tasks } from './data';
import type { Task } from './data/types';
import { useDebouncedValue } from './hooks/useDebouncedValue';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  DEFAULT_PREFERENCES,
  isPreferences,
  parseCommandFavoriteKey,
  STORAGE_KEY,
  toggleInList,
  type Preferences,
  type Theme,
} from './lib/preferences';
import {
  createSnippet,
  isSnippetList,
  MY_COMMANDS_CATEGORY,
  MY_COMMANDS_CATEGORY_ID,
  SNIPPETS_STORAGE_KEY,
  updateSnippet,
  type Snippet,
  type SnippetInput,
} from './lib/snippets';
import { searchAll, type SearchResult } from './search';

type EditorState = { mode: 'new' } | { mode: 'edit'; snippet: Snippet } | null;

export default function App() {
  const [preferences, setPreferences] = useLocalStorage<Preferences>(
    STORAGE_KEY,
    DEFAULT_PREFERENCES,
    isPreferences,
  );
  const [snippets, setSnippets] = useLocalStorage<Snippet[]>(
    SNIPPETS_STORAGE_KEY,
    [],
    isSnippetList,
  );
  const [searchInput, setSearchInput] = useState('');
  const query = useDebouncedValue(searchInput, 100);
  const [selectedManagers, setSelectedManagers] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editor, setEditor] = useState<EditorState>(null);

  useEffect(() => {
    const root = document.documentElement;
    const media =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    const applyTheme = (): void => {
      const dark =
        preferences.theme === 'dark' || (preferences.theme === 'system' && media?.matches === true);
      root.classList.toggle('dark', dark);
    };

    applyTheme();

    if (preferences.theme === 'system' && media?.addEventListener) {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
  }, [preferences.theme]);

  const allCategories = useMemo(() => [...categories, MY_COMMANDS_CATEGORY], []);
  const taskCounts = useMemo(
    () => ({
      ...Object.fromEntries(
        categories.map((category) => [category.id, getTasksByCategory(category.id).length]),
      ),
      [MY_COMMANDS_CATEGORY_ID]: snippets.length,
    }),
    [snippets.length],
  );
  const results = useMemo(
    () =>
      searchAll(query, {
        managers: selectedManagers,
        category: selectedCategory ?? undefined,
        categories: allCategories,
        snippets,
      }),
    [query, selectedManagers, selectedCategory, allCategories, snippets],
  );
  const favoriteTasks = useMemo(
    () =>
      preferences.favoriteTasks.flatMap((id) => {
        const task = tasks.find((candidate) => candidate.id === id);
        return task ? [task] : [];
      }),
    [preferences.favoriteTasks],
  );
  const favoriteCommands = useMemo<FavoriteCommandEntry[]>(
    () =>
      preferences.favoriteCommands.flatMap((key) => {
        const parsed = parseCommandFavoriteKey(key);
        if (!parsed) return [];

        const task = tasks.find((candidate) => candidate.id === parsed.taskId);
        const variant = task?.variants.find((candidate) => candidate.manager === parsed.managerId);
        if (!task || !variant) return [];

        return [{ key, task, variant, manager: getManager(parsed.managerId) }];
      }),
    [preferences.favoriteCommands],
  );
  const showFavorites =
    query.trim().length === 0 &&
    selectedCategory === null &&
    (favoriteTasks.length > 0 || favoriteCommands.length > 0);

  const toggleManager = useCallback((id: string) => {
    setSelectedManagers((current) => toggleInList(current, id));
  }, []);
  const toggleTaskFavorite = useCallback(
    (id: string) => {
      setPreferences((current) => ({
        ...current,
        favoriteTasks: toggleInList(current.favoriteTasks, id),
      }));
    },
    [setPreferences],
  );
  const toggleCommandFavorite = useCallback(
    (key: string) => {
      setPreferences((current) => ({
        ...current,
        favoriteCommands: toggleInList(current.favoriteCommands, key),
      }));
    },
    [setPreferences],
  );
  const togglePreferredManager = useCallback(
    (id: string) => {
      setPreferences((current) => ({
        ...current,
        preferredManagers: toggleInList(current.preferredManagers, id),
      }));
    },
    [setPreferences],
  );
  const setTheme = useCallback(
    (theme: Theme) => {
      setPreferences((current) => ({ ...current, theme }));
    },
    [setPreferences],
  );
  const setHideUnverified = useCallback(
    (hideUnverified: boolean) => {
      setPreferences((current) => ({ ...current, hideUnverified }));
    },
    [setPreferences],
  );
  const saveSnippet = useCallback(
    (input: SnippetInput) => {
      if (editor?.mode === 'edit') {
        const id = editor.snippet.id;
        setSnippets((current) =>
          current.map((snippet) => (snippet.id === id ? updateSnippet(snippet, input) : snippet)),
        );
      } else {
        setSnippets((current) => [createSnippet(input), ...current]);
      }

      setEditor(null);
    },
    [editor, setSnippets],
  );
  const deleteSnippet = useCallback(
    (id: string) => {
      const snippet = snippets.find((candidate) => candidate.id === id);
      if (!snippet) return;
      if (!window.confirm(`Delete "${snippet.title}"? This cannot be undone.`)) return;

      setSnippets((current) => current.filter((candidate) => candidate.id !== id));
    },
    [snippets, setSnippets],
  );
  const startNewSnippet = useCallback(() => {
    setSelectedCategory(MY_COMMANDS_CATEGORY_ID);
    setEditor({ mode: 'new' });
  }, []);
  const handleImport = useCallback(
    (data: { preferences: Preferences; snippets: Snippet[] }) => {
      setPreferences(data.preferences);
      setSnippets(data.snippets);
      setEditor(null);
    },
    [setPreferences, setSnippets],
  );
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const clearFilters = useCallback(() => {
    setSearchInput('');
    setSelectedManagers([]);
    setSelectedCategory(null);
  }, []);

  const renderTaskCard = (task: Task) => (
    <TaskCard
      key={task.id}
      task={task}
      managers={managers}
      preferredManagers={preferences.preferredManagers}
      isFavorite={preferences.favoriteTasks.includes(task.id)}
      onToggleFavorite={toggleTaskFavorite}
      favoriteCommands={preferences.favoriteCommands}
      onToggleCommandFavorite={toggleCommandFavorite}
      hideUnverified={preferences.hideUnverified}
    />
  );
  const renderResult = (result: SearchResult) => {
    if (result.kind === 'task') return renderTaskCard(result.task);

    return (
      <SnippetCard
        key={result.snippet.id}
        snippet={result.snippet}
        onEdit={() => setEditor({ mode: 'edit', snippet: result.snippet })}
        onDelete={() => deleteSnippet(result.snippet.id)}
      />
    );
  };

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-50">
      <div className="flex min-h-screen">
        <Sidebar
          categories={allCategories}
          taskCounts={taskCounts}
          selectedCategory={selectedCategory}
          onSelect={setSelectedCategory}
          open={drawerOpen}
          onClose={closeDrawer}
        />

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open categories"
                className="rounded-md p-1 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              >
                <Menu size={20} aria-hidden="true" />
              </button>
              <h1 className="text-lg font-semibold tracking-tight">Cyndr</h1>
              <SpeedInfo />

              <div className="ml-auto flex flex-wrap items-center gap-3">
                <PwaControls />
                <BackupPanel
                  preferences={preferences}
                  snippets={snippets}
                  onImport={handleImport}
                />
                <button
                  type="button"
                  onClick={startNewSnippet}
                  aria-label="Add command"
                  className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2 py-1 text-xs font-medium text-white hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
                >
                  <Plus size={13} aria-hidden="true" />
                  Add command
                </button>
                <ThemeToggle value={preferences.theme} onChange={setTheme} />
                <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={preferences.hideUnverified}
                    onChange={(event) => setHideUnverified(event.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
                  />
                  Hide unverified
                </label>
              </div>
            </div>

            <SearchBar value={searchInput} onValueChange={setSearchInput} />
            <ManagerFilter
              managers={managers}
              selected={selectedManagers}
              onToggle={toggleManager}
              preferred={preferences.preferredManagers}
              onTogglePreferred={togglePreferredManager}
            />
          </header>

          <section className="px-4 py-5">
            {editor && (
              <section
                aria-labelledby="snippet-editor-heading"
                className="mb-6 rounded-xl border border-violet-200 bg-violet-50/40 p-4 dark:border-violet-900 dark:bg-violet-950/30"
              >
                <h2
                  id="snippet-editor-heading"
                  className="text-sm font-semibold text-slate-800 dark:text-slate-100"
                >
                  {editor.mode === 'edit' ? 'Edit command' : 'Add command'}
                </h2>
                <SnippetEditor
                  key={editor.mode === 'edit' ? editor.snippet.id : 'new'}
                  snippet={editor.mode === 'edit' ? editor.snippet : undefined}
                  onSave={saveSnippet}
                  onCancel={() => setEditor(null)}
                />
              </section>
            )}

            {showFavorites && (
              <section aria-labelledby="favorites-heading" className="mb-8">
                <h2
                  id="favorites-heading"
                  className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100"
                >
                  Favorites
                </h2>
                <div className="grid gap-4">{favoriteTasks.map(renderTaskCard)}</div>
                <FavoriteCommands entries={favoriteCommands} onToggle={toggleCommandFavorite} />
              </section>
            )}

            <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
              {results.length} {results.length === 1 ? 'result' : 'results'}
            </p>
            {results.length === 0 ? (
              <EmptyState
                onClear={clearFilters}
                title={selectedCategory === MY_COMMANDS_CATEGORY_ID ? 'No commands yet' : undefined}
                message={
                  selectedCategory === MY_COMMANDS_CATEGORY_ID
                    ? 'Use Add command to create your first snippet.'
                    : undefined
                }
              />
            ) : (
              <div className="grid gap-4">{results.map(renderResult)}</div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

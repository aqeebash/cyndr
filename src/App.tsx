import { Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { Badge } from './components/Badge';
import { BackupPanel } from './components/BackupPanel';
import { EmptyState } from './components/EmptyState';
import { FavoritesPanel } from './components/FavoritesPanel';
import { type FavoriteCommandEntry } from './components/FavoriteCommands';
import { FilterChips } from './components/FilterChips';
import type { RailItem } from './components/IconRail';
import { PwaControls } from './components/PwaControls';
import { SearchBar } from './components/SearchBar';
import { SegmentedControl, type ResultView } from './components/SegmentedControl';
import { SettingsMenu } from './components/SettingsMenu';
import { SnippetCard } from './components/SnippetCard';
import { SnippetEditor } from './components/SnippetEditor';
import { SpeedInfo } from './components/SpeedInfo';
import { TaskCard } from './components/TaskCard';
import { TaskListRow } from './components/TaskListRow';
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
  const [editor, setEditor] = useState<EditorState>(null);
  const [view, setView] = useState<ResultView>('cards');
  const [activeNav, setActiveNav] = useState<RailItem>('browse');
  const [settingsOpen, setSettingsOpen] = useState(false);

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
  const managerCounts = useMemo(() => {
    const counts: Record<string, number> = { all: tasks.length };
    for (const manager of managers) {
      counts[manager.id] = tasks.filter((task) =>
        task.variants.some((variant) => variant.manager === manager.id),
      ).length;
    }
    return counts;
  }, []);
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
  const activeCategory = allCategories.find((category) => category.id === selectedCategory);

  const toggleManager = useCallback((id: string) => {
    setSelectedManagers((current) => toggleInList(current, id));
  }, []);
  const clearManagers = useCallback(() => setSelectedManagers([]), []);
  const selectCategory = useCallback(
    (id: string | null) => {
      setSelectedCategory(id);
      setActiveNav('browse');
    },
    [],
  );
  const navigate = useCallback(
    (item: RailItem) => {
      setActiveNav(item);
      if (item === 'browse') {
        setSelectedCategory(null);
      } else if (item === 'my-commands') {
        setSelectedCategory(MY_COMMANDS_CATEGORY_ID);
      } else if (item === 'favorites') {
        setSearchInput('');
        setSelectedCategory(null);
        document.getElementById('favorites-panel')?.scrollIntoView?.({ block: 'nearest' });
      } else {
        setSettingsOpen(true);
      }
    },
    [setSearchInput],
  );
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
  const clearFilters = useCallback(() => {
    setSearchInput('');
    setSelectedManagers([]);
    setSelectedCategory(null);
  }, [setSearchInput]);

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
    if (result.kind === 'task') {
      return view === 'cards' ? (
        renderTaskCard(result.task)
      ) : (
        <TaskListRow
          key={result.task.id}
          task={result.task}
          managers={managers}
          preferredManagers={preferences.preferredManagers}
        />
      );
    }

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
    <AppShell
      categories={allCategories}
      taskCounts={taskCounts}
      selectedCategory={selectedCategory}
      onSelectCategory={selectCategory}
      managers={managers}
      selectedManagers={selectedManagers}
      onToggleManager={toggleManager}
      preferredManagers={preferences.preferredManagers}
      onTogglePreferred={togglePreferredManager}
      activeNav={activeNav}
      onNavigate={navigate}
      theme={preferences.theme}
      onThemeChange={setTheme}
      title={activeCategory?.name ?? 'Commands'}
      search={<SearchBar value={searchInput} onValueChange={setSearchInput} />}
      actions={
        <>
          <button
            type="button"
            onClick={() => navigate('favorites')}
            className="hidden h-12 items-center gap-2 rounded-full bg-ink px-5 text-chip font-semibold text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink panel:inline-flex"
          >
            Favorites
            <Badge tone="count" decorative>
              {preferences.favoriteTasks.length + preferences.favoriteCommands.length}
            </Badge>
          </button>
          <SettingsMenu open={settingsOpen} onToggle={() => setSettingsOpen((open) => !open)}>
            <div className="space-y-4">
              <button
                type="button"
                onClick={startNewSnippet}
                aria-label="Add command"
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-chip font-semibold text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
                Add command
              </button>
              <label className="flex items-center gap-2 text-body text-ink-2">
                <input
                  type="checkbox"
                  checked={preferences.hideUnverified}
                  onChange={(event) => setHideUnverified(event.target.checked)}
                  className="h-4 w-4 rounded border-line accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                />
                Hide unverified
              </label>
              <div className="border-t border-line pt-3">
                <BackupPanel
                  preferences={preferences}
                  snippets={snippets}
                  onImport={handleImport}
                />
              </div>
              <div className="border-t border-line pt-3">
                <PwaControls />
              </div>
            </div>
          </SettingsMenu>
        </>
      }
      aside={
        <FavoritesPanel
          entries={favoriteCommands}
          favoriteTasks={favoriteTasks}
          onToggle={toggleCommandFavorite}
        />
      }
    >
      {editor && (
        <section
          aria-labelledby="snippet-editor-heading"
          className="mb-5 rounded-card border border-line bg-card p-5 shadow-card"
        >
          <h2 id="snippet-editor-heading" className="text-card-title font-semibold text-ink">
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

      <div className="mb-5 flex flex-col gap-3 rounded-panel bg-panel p-3 panel:p-4 wide:flex-row wide:items-center wide:justify-between">
        <FilterChips
          managers={managers}
          counts={managerCounts}
          selected={selectedManagers}
          onToggle={toggleManager}
          onClear={clearManagers}
        />
        <div className="flex shrink-0 items-center gap-2">
          <SpeedInfo />
          <SegmentedControl value={view} onChange={setView} />
        </div>
      </div>

      {showFavorites && (
        <section aria-labelledby="starred-tasks-heading" className="mb-6">
          <h2 id="starred-tasks-heading" className="mb-3 text-card-title font-semibold text-ink">
            Starred tasks
          </h2>
          <div className="grid gap-4 panel:grid-cols-2">{favoriteTasks.map(renderTaskCard)}</div>
        </section>
      )}

      <p className="mb-3 text-body text-ink-2">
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
        <div className={`grid gap-4 ${view === 'cards' ? 'panel:grid-cols-2' : ''}`}>
          {results.map(renderResult)}
        </div>
      )}
    </AppShell>
  );
}

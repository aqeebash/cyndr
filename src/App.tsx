import { Plus } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { Badge } from './components/Badge';
import { BackupPanel } from './components/BackupPanel';
import { EmptyState } from './components/EmptyState';
import { FavoritesPanel } from './components/FavoritesPanel';
import { FilterChips } from './components/FilterChips';
import type { RailItem } from './components/IconRail';
import { PwaControls } from './components/PwaControls';
import { SearchBar } from './components/SearchBar';
import {
  SegmentedControl,
  type ResultView,
} from './components/SegmentedControl';
import { SettingsMenu } from './components/SettingsMenu';
import { SnippetCard } from './components/SnippetCard';
import { SnippetEditor } from './components/SnippetEditor';
import { SpeedInfo } from './components/SpeedInfo';
import { Switch } from './components/Switch';
import { TaskCard } from './components/TaskCard';
import { TaskListRow } from './components/TaskListRow';
import { ViewSwitcher } from './components/ViewSwitcher';
import { categories, managers, tasks } from './data';
import { useDebouncedValue } from './hooks/useDebouncedValue';
import { useHashView } from './hooks/useHashView';
import { useLocalStorage } from './hooks/useLocalStorage';
import type { UserData } from './lib/backup';
import {
  countValidFavorites,
  FAVORITES_STORAGE_KEY,
  isFavoriteList,
  migrateLegacyFavorites,
  resolveFavorites,
  taskFavoriteKey,
  toggleFavorite,
} from './lib/favorites';
import {
  isPreferences,
  readNormalizedPreferences,
  STORAGE_KEY,
  type Preferences,
} from './lib/preferences';
import { selectTasks, type TaskView } from './lib/selectTasks';
import {
  createSnippet,
  isSnippetList,
  SNIPPETS_STORAGE_KEY,
  updateSnippet,
  type Snippet,
  type SnippetInput,
} from './lib/snippets';

type EditorState = { mode: 'new' } | { mode: 'edit'; snippet: Snippet } | null;

export default function App() {
  const [preferences, setPreferences] = useLocalStorage<Preferences>(
    STORAGE_KEY,
    readNormalizedPreferences(),
    isPreferences,
  );
  const [snippets, setSnippets] = useLocalStorage<Snippet[]>(
    SNIPPETS_STORAGE_KEY,
    [],
    isSnippetList,
  );
  const [favorites, setFavorites] = useLocalStorage<string[]>(
    FAVORITES_STORAGE_KEY,
    migrateLegacyFavorites(),
    isFavoriteList,
  );
  const [view, navigateView] = useHashView();
  const [searchInput, setSearchInput] = useState('');
  const query = useDebouncedValue(searchInput, 100);
  const [selectedManagers, setSelectedManagers] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorState>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const result = useMemo(
    () =>
      selectTasks({
        filters: {
          view,
          query,
          managers: selectedManagers,
          category: selectedCategory,
          verifiedOnly: preferences.verifiedOnly,
        },
        managers,
        categories,
        tasks,
        snippets,
        favorites,
        preferredManagers: preferences.preferredManagers,
      }),
    [view, query, selectedManagers, selectedCategory, preferences, snippets, favorites],
  );

  const favoriteEntries = useMemo(
    () => resolveFavorites(favorites, tasks, managers),
    [favorites],
  );
  const favoriteCount = countValidFavorites(favorites, tasks, managers);
  const hasFilters =
    query.trim().length > 0 ||
    selectedManagers.length > 0 ||
    selectedCategory !== null ||
    preferences.verifiedOnly;
  const activeCategory = categories.find((category) => category.id === selectedCategory);
  const title =
    view === 'favorites'
      ? 'Favorites'
      : view === 'mine'
        ? 'My commands'
        : (activeCategory?.name ?? 'Commands');

  const toggleManager = useCallback((id: string) => {
    setSelectedManagers((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }, []);
  const clearManagers = useCallback(() => setSelectedManagers([]), []);
  const selectCategory = useCallback((id: string | null) => setSelectedCategory(id), []);
  const navigate = useCallback(
    (item: RailItem) => {
      if (item === 'settings') {
        setSettingsOpen(true);
        return;
      }
      navigateView(item === 'my-commands' ? 'mine' : item);
    },
    [navigateView],
  );
  const goToBrowseWithClear = useCallback(() => {
    navigateView('browse');
    setSearchInput('');
    setSelectedManagers([]);
    setSelectedCategory(null);
  }, [navigateView, setSearchInput]);
  const toggleTaskFavorite = useCallback(
    (id: string) => {
      setFavorites((current) => toggleFavorite(current, taskFavoriteKey(id)));
    },
    [setFavorites],
  );
  const toggleCommandFavorite = useCallback(
    (key: string) => setFavorites((current) => toggleFavorite(current, key)),
    [setFavorites],
  );
  const togglePreferredManager = useCallback(
    (id: string) => {
      setPreferences((current) => ({
        ...current,
        preferredManagers: current.preferredManagers.includes(id)
          ? current.preferredManagers.filter((item) => item !== id)
          : [...current.preferredManagers, id],
      }));
    },
    [setPreferences],
  );
  const setViewMode = useCallback(
    (mode: ResultView) => setPreferences((current) => ({ ...current, view: mode })),
    [setPreferences],
  );
  const setVerifiedOnly = useCallback(
    (verifiedOnly: boolean) => setPreferences((current) => ({ ...current, verifiedOnly })),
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
  const startNewSnippet = useCallback(() => setEditor({ mode: 'new' }), []);
  const handleImport = useCallback(
    (data: UserData) => {
      setPreferences(data.preferences);
      setFavorites(data.favorites);
      setSnippets(data.snippets);
      setEditor(null);
    },
    [setPreferences, setFavorites, setSnippets],
  );
  const clearFilters = useCallback(() => {
    setSearchInput('');
    setSelectedManagers([]);
    setSelectedCategory(null);
    setVerifiedOnly(false);
  }, [setSearchInput, setVerifiedOnly]);

  const renderResult = (item: TaskView) => {
    const snippet = item.snippet;
    if (item.kind === 'snippet' && snippet) {
      return (
        <SnippetCard
          key={item.id}
          snippet={snippet}
          onEdit={() => setEditor({ mode: 'edit', snippet })}
          onDelete={() => deleteSnippet(snippet.id)}
        />
      );
    }

    const task = item.task;
    if (!task) return null;

    return preferences.view === 'cards' ? (
      <TaskCard
        key={item.id}
        task={task}
        managers={managers}
        preferredManagers={preferences.preferredManagers}
        variants={item.variants}
        isFavorite={favorites.includes(taskFavoriteKey(task.id))}
        onToggleFavorite={toggleTaskFavorite}
        favoriteCommands={favorites}
        onToggleCommandFavorite={toggleCommandFavorite}
      />
    ) : (
      <TaskListRow
        key={item.id}
        task={task}
        managers={managers}
        preferredManagers={preferences.preferredManagers}
        variants={item.variants}
        isFavorite={favorites.includes(taskFavoriteKey(task.id))}
        onToggleFavorite={toggleTaskFavorite}
      />
    );
  };

  const filterBar = (
    <div className="flex flex-col gap-2">
      <FilterChips
        managers={managers}
        counts={result.managerCounts}
        allCount={result.allManagersCount}
        selected={selectedManagers}
        onToggle={toggleManager}
        onClear={clearManagers}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Switch
          checked={preferences.verifiedOnly}
          onChange={setVerifiedOnly}
          label="Verified only"
          testId="verified-switch"
        />
        <span className="text-body tabular-nums text-ink-2">
          {result.total} {result.total === 1 ? 'result' : 'results'}
        </span>
        {hasFilters && (
          <button
            type="button"
            data-testid="clear-filters"
            onClick={clearFilters}
            className="rounded-full text-body font-medium text-ink underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Clear filters
          </button>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <SpeedInfo />
          <SegmentedControl value={preferences.view} onChange={setViewMode} />
        </div>
      </div>
    </div>
  );

  return (
    <AppShell
      categories={categories}
      counts={result.categoryCounts}
      allCount={result.allCategoriesCount}
      selectedCategory={selectedCategory}
      onSelectCategory={selectCategory}
      managers={managers}
      selectedManagers={selectedManagers}
      onToggleManager={toggleManager}
      preferredManagers={preferences.preferredManagers}
      onTogglePreferred={togglePreferredManager}
      activeNav={view === 'mine' ? 'my-commands' : view}
      onNavigate={navigate}
      onLogoClick={goToBrowseWithClear}
      title={title}
      search={<SearchBar value={searchInput} onValueChange={setSearchInput} />}
      filters={filterBar}
      viewSwitcher={<ViewSwitcher active={view} onNavigate={navigateView} />}
      panelCount={favoriteCount}
      actions={
        <>
          <button
            type="button"
            data-testid="favorites-pill"
            onClick={() => navigateView(view === 'favorites' ? 'browse' : 'favorites')}
            aria-pressed={view === 'favorites'}
            className={`hidden h-12 items-center gap-2 rounded-full px-5 text-chip font-semibold transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink panel:inline-flex ${
              view === 'favorites' ? 'bg-accent-soft text-ink' : 'bg-ink text-on-solid'
            }`}
          >
            Favorites
            <Badge tone="count" decorative>
              {favoriteCount}
            </Badge>
          </button>
          <SettingsMenu open={settingsOpen} onToggle={() => setSettingsOpen((open) => !open)}>
            <div className="space-y-4">
              <button
                type="button"
                data-testid="add-open"
                onClick={startNewSnippet}
                aria-label="Add command"
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-chip font-semibold text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
                Add command
              </button>
              <div className="border-t border-line pt-3">
                <BackupPanel
                  preferences={preferences}
                  favorites={favorites}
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
          entries={favoriteEntries}
          results={result.tasks}
          managers={managers}
          onToggle={(key) => setFavorites((current) => toggleFavorite(current, key))}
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

      {result.total === 0 ? (
        preferences.verifiedOnly && view !== 'mine' ? (
          <div className="flex flex-col items-center rounded-card border border-line bg-card px-6 py-14 text-center shadow-card">
            <h2 className="text-card-title font-semibold text-ink">No verified commands yet</h2>
            <p className="mt-2 max-w-sm text-body text-ink-2">
              Built-in commands are still being verified.
            </p>
            <button
              type="button"
              onClick={() => setVerifiedOnly(false)}
              className="mt-5 inline-flex h-11 items-center rounded-full bg-ink px-5 text-chip font-semibold text-on-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Show all commands
            </button>
          </div>
        ) : view === 'favorites' ? (
          <div className="rounded-card border border-line bg-card px-6 py-14 text-center shadow-card">
            <h2 className="text-card-title font-semibold text-ink">Nothing starred yet</h2>
            <p className="mt-2 text-body text-ink-2">
              Tap the star on any task or command.
            </p>
          </div>
        ) : (
          <EmptyState onClear={clearFilters} />
        )
      ) : (
        <div className="task-grid" data-view={preferences.view}>
          {result.tasks.map(renderResult)}
        </div>
      )}
    </AppShell>
  );
}

import { useCallback, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { Badge } from './components/Badge';
import { EmptyState } from './components/EmptyState';
import { FilterChips } from './components/FilterChips';
import type { RailItem } from './components/IconRail';
import { Notice } from './components/Notice';
import { PackSwitcher } from './components/PackSwitcher';
import { PopoverProvider } from './components/Popover';
import { RightPanel } from './components/RightPanel';
import { SearchBar } from './components/SearchBar';
import { SegmentedControl, type ResultView } from './components/SegmentedControl';
import { SnippetCard } from './components/SnippetCard';
import { SpeedInfo } from './components/SpeedInfo';
import { Switch } from './components/Switch';
import { TaskCard } from './components/TaskCard';
import { TaskListRow } from './components/TaskListRow';
import { VerifiedFilter } from './components/VerifiedFilter';
import { ViewSwitcher } from './components/ViewSwitcher';
import { categories, managers, packs, tasks } from './data';
import { useDebouncedValue } from './hooks/useDebouncedValue';
import { useHashView } from './hooks/useHashView';
import { useLocalStorage } from './hooks/useLocalStorage';
import type { UserData } from './lib/backup';
import type { EditorState } from './lib/editor';
import {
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
  type VerifiedFilter as VerifiedFilterValue,
} from './lib/preferences';
import { categoriesInPack, resolvePackId } from './lib/packs';
import { selectTasks, type TaskView } from './lib/selectTasks';
import {
  createSnippet,
  isSnippetList,
  SNIPPETS_STORAGE_KEY,
  updateSnippet,
  type Snippet,
  type SnippetInput,
} from './lib/snippets';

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
  const [addOpenRequest, setAddOpenRequest] = useState(0);
  const [panelOpenRequest, setPanelOpenRequest] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const packIdPreference = preferences.packId;
  const activePackId = resolvePackId(packs, packIdPreference);
  const activeOrdering = packs.find((pack) => pack.id === activePackId)?.ordering;
  const visibleCategories = categoriesInPack(categories, activePackId);
  const { verifiedFilter, searchAllPacks, preferredManagers } = preferences;

  const result = useMemo(
    () =>
      selectTasks({
        filters: {
          view,
          query,
          managers: selectedManagers,
          category: selectedCategory,
          verifiedFilter,
          packId: resolvePackId(packs, packIdPreference),
          searchAllPacks,
        },
        managers,
        categories,
        packs,
        tasks,
        snippets,
        favorites,
        preferredManagers,
      }),
    [
      view,
      query,
      selectedManagers,
      selectedCategory,
      verifiedFilter,
      searchAllPacks,
      preferredManagers,
      packIdPreference,
      snippets,
      favorites,
    ],
  );

  const favoriteEntries = useMemo(() => resolveFavorites(favorites, tasks), [favorites]);
  const favoriteCount = favoriteEntries.length;
  const hasFilters =
    query.trim().length > 0 ||
    selectedManagers.length > 0 ||
    selectedCategory !== null ||
    preferences.verifiedFilter !== 'all' ||
    preferences.searchAllPacks;
  const activeCategory = visibleCategories.find((category) => category.id === selectedCategory);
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
    (item: RailItem) => navigateView(item === 'my-commands' ? 'mine' : item),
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
  const openPanel = useCallback(() => setPanelOpenRequest((current) => current + 1), []);
  const setViewMode = useCallback(
    (mode: ResultView) => setPreferences((current) => ({ ...current, view: mode })),
    [setPreferences],
  );
  const setVerificationFilter = useCallback(
    (verifiedFilter: VerifiedFilterValue) =>
      setPreferences((current) => ({ ...current, verifiedFilter })),
    [setPreferences],
  );
  const selectPack = useCallback(
    (packId: string) => {
      setPreferences((current) => ({ ...current, packId }));
      setSelectedManagers([]);
      setSelectedCategory(null);
    },
    [setPreferences],
  );
  const toggleSearchAllPacks = useCallback(
    (searchAllPacks: boolean) =>
      setPreferences((current) => ({ ...current, searchAllPacks })),
    [setPreferences],
  );
  const openAddCommand = useCallback(() => {
    setEditor({ mode: 'new' });
    setAddOpenRequest((current) => current + 1);
    setPanelOpenRequest((current) => current + 1);
  }, []);
  const editSnippet = useCallback((snippet: Parameters<typeof updateSnippet>[0]) => {
    setEditor({ mode: 'edit', snippet });
    setAddOpenRequest((current) => current + 1);
    setPanelOpenRequest((current) => current + 1);
  }, []);
  const cancelEditor = useCallback(() => setEditor(null), []);
  const saveSnippet = useCallback(
    (input: SnippetInput) => {
      const wasEditing = editor?.mode === 'edit';
      if (wasEditing) {
        const id = editor.snippet.id;
        setSnippets((current) =>
          current.map((snippet) => (snippet.id === id ? updateSnippet(snippet, input) : snippet)),
        );
      } else {
        setSnippets((current) => [createSnippet(input), ...current]);
      }

      setEditor(null);
      setNotice(wasEditing ? 'Command updated' : 'Command added');
    },
    [editor, setSnippets],
  );
  const deleteSnippet = useCallback(
    (id: string) => {
      const snippet = snippets.find((candidate) => candidate.id === id);
      if (!snippet) return;
      if (!window.confirm(`Delete "${snippet.title}"? This cannot be undone.`)) return;

      setSnippets((current) => current.filter((candidate) => candidate.id !== id));
      if (editor?.mode === 'edit' && editor.snippet.id === id) setEditor(null);
      setNotice('Command deleted');
    },
    [editor, snippets, setSnippets],
  );
  const handleImport = useCallback(
    (data: UserData) => {
      setPreferences(data.preferences);
      setFavorites(data.favorites);
      setSnippets(data.snippets);
      setEditor(null);
      setNotice('Backup imported');
    },
    [setPreferences, setFavorites, setSnippets],
  );
  const dismissNotice = useCallback(() => setNotice(null), []);
  const clearFilters = useCallback(() => {
    setSearchInput('');
    setSelectedManagers([]);
    setSelectedCategory(null);
    setPreferences((current) => ({
      ...current,
      verifiedFilter: 'all',
      searchAllPacks: false,
    }));
  }, [setSearchInput, setPreferences]);

  const renderResult = (item: TaskView) => {
    const snippet = item.snippet;
    if (item.kind === 'snippet' && snippet) {
      return (
        <SnippetCard
          key={item.id}
          snippet={snippet}
          onEdit={() => editSnippet(snippet)}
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
        ordering={item.ordering}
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
        ordering={item.ordering}
        variants={item.variants}
        isFavorite={favorites.includes(taskFavoriteKey(task.id))}
        onToggleFavorite={toggleTaskFavorite}
      />
    );
  };

  const filterBar = (
    <div className="flex flex-col gap-2">
      <FilterChips
        managers={result.availableManagers}
        counts={result.managerCounts}
        allCount={result.allManagersCount}
        selected={selectedManagers}
        onToggle={toggleManager}
        onClear={clearManagers}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <VerifiedFilter
          value={preferences.verifiedFilter}
          onChange={setVerificationFilter}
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
          <SpeedInfo ordering={activeOrdering} />
          <SegmentedControl value={preferences.view} onChange={setViewMode} />
        </div>
      </div>
    </div>
  );

  const sidebarTop = (
    <div className="mb-5 border-b border-line pb-4">
      <PackSwitcher packs={packs} activePackId={activePackId} onSelect={selectPack} />
      <Switch
        checked={preferences.searchAllPacks}
        onChange={toggleSearchAllPacks}
        label="Search all packs"
        testId="search-all-packs"
      />
    </div>
  );

  return (
    <PopoverProvider>
      <AppShell
        categories={visibleCategories}
        sidebarTop={sidebarTop}
        counts={result.categoryCounts}
        allCount={result.allCategoriesCount}
        selectedCategory={selectedCategory}
        onSelectCategory={selectCategory}
        activeNav={view === 'mine' ? 'my-commands' : view}
        onNavigate={navigate}
        onLogoClick={goToBrowseWithClear}
        title={title}
        search={<SearchBar value={searchInput} onValueChange={setSearchInput} />}
        filters={filterBar}
        viewSwitcher={<ViewSwitcher active={view} onNavigate={navigateView} />}
        panelCount={favoriteCount}
        panelOpenRequest={panelOpenRequest}
        onOpenPanel={openPanel}
        actions={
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
        }
        aside={
          <RightPanel
            entries={favoriteEntries}
            results={result.tasks}
            managers={managers}
            onToggleFavorite={toggleCommandFavorite}
            editor={editor}
            openRequest={addOpenRequest}
            onOpenEditor={openAddCommand}
            onCancelEditor={cancelEditor}
            onSaveEditor={saveSnippet}
            onDeleteSnippet={deleteSnippet}
            preferences={preferences}
            favoriteKeys={favorites}
            snippets={snippets}
            onImport={handleImport}
          />
        }
      >
        {result.total === 0 ? (
          view === 'favorites' && favoriteCount === 0 ? (
            <div className="rounded-card border border-line bg-card px-6 py-14 text-center shadow-card">
              <h2 className="text-card-title font-semibold text-ink">Nothing starred yet</h2>
              <p className="mt-2 text-body text-ink-2">Tap the star on any task or command.</p>
            </div>
          ) : view === 'mine' && snippets.length === 0 ? (
            <div className="flex flex-col items-center rounded-card border border-line bg-card px-6 py-14 text-center shadow-card">
              <h2 className="text-card-title font-semibold text-ink">No commands yet</h2>
              <p className="mt-2 text-body text-ink-2">
                Add your own command to keep it on this device.
              </p>
              <button
                type="button"
                onClick={openAddCommand}
                className="mt-5 inline-flex h-11 items-center rounded-full bg-ink px-5 text-chip font-semibold text-on-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                Add command
              </button>
            </div>
          ) : preferences.verifiedFilter === 'verified' && view !== 'mine' ? (
            <div className="flex flex-col items-center rounded-card border border-line bg-card px-6 py-14 text-center shadow-card">
              <h2 className="text-card-title font-semibold text-ink">No verified commands yet</h2>
              <p className="mt-2 max-w-sm text-body text-ink-2">
                Built-in commands are still being verified.
              </p>
              <button
                type="button"
                onClick={() => setVerificationFilter('all')}
                className="mt-5 inline-flex h-11 items-center rounded-full bg-ink px-5 text-chip font-semibold text-on-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                Show all commands
              </button>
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
      {notice && <Notice message={notice} onDismiss={dismissNotice} />}
    </PopoverProvider>
  );
}

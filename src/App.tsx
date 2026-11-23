import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { EmptyPanel } from './components/DetailPrimitives';
import { CommandDetail } from './components/CommandDetail';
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
import { SnippetListRow } from './components/SnippetListRow';
import { SpeedInfo } from './components/SpeedInfo';

import { TaskCard } from './components/TaskCard';
import { TaskListRow } from './components/TaskListRow';
import { VerifiedFilter } from './components/VerifiedFilter';
import { ViewSwitcher } from './components/ViewSwitcher';
import { categories, flags, managers, packs, tasks } from './data';
import { useDebouncedValue } from './hooks/useDebouncedValue';
import { useHashView, type AppView } from './hooks/useHashView';
import { useLocalStorage } from './hooks/useLocalStorage';
import type { BackupExtras, UserData } from './lib/backup';
import {
  COLLECTIONS_STORAGE_KEY,
  isCollectionList,
  type Collection,
} from './lib/collections';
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
  categoriesInPack,
  orderingForTask,
  resolvePackId,
  statsForPacks,
} from './lib/packs';
import {
  isPreferences,
  readNormalizedPreferences,
  STORAGE_KEY,
  type Preferences,
  type VerifiedFilter as VerifiedFilterValue,
} from './lib/preferences';
import {
  isSearchHistory,
  isUsageMap,
  recordSearch,
  recordUsage,
  SEARCH_HISTORY_STORAGE_KEY,
  USAGE_STORAGE_KEY,
  type SearchEntry,
} from './lib/searchHistory';
import { isShell, SHELL_STORAGE_KEY, type Shell } from './lib/shell';
import { selectTasks, type TaskView, type ViewMode } from './lib/selectTasks';
import {
  createSnippet,
  isSnippetList,
  SNIPPETS_STORAGE_KEY,
  updateSnippet,
  type Snippet,
  type SnippetInput,
} from './lib/snippets';
import { isTemplateList, TEMPLATES_STORAGE_KEY, type Template } from './lib/templates';
import { isWorkflowList, WORKFLOWS_STORAGE_KEY, type Workflow } from './lib/workflows';
import { BuilderView, type BuilderRequest } from './views/BuilderView';
import { CollectionsView, type CollectionRequest } from './views/CollectionsView';
import { FlagsView } from './views/FlagsView';
import { PacksView } from './views/PacksView';
import { SettingsView } from './views/SettingsView';
import { TemplatesView, type TemplateDraft } from './views/TemplatesView';
import { WorkflowsView } from './views/WorkflowsView';

const VIEW_TITLES: Record<RailItem, string> = {
  browse: 'Commands',
  favorites: 'Favorites',
  mine: 'My commands',
  flags: 'Flag explorer',
  builder: 'Command builder',
  templates: 'Templates',
  collections: 'Collections',
  workflows: 'Workflows',
  packs: 'Command packs',
  settings: 'Settings',
};

const SEARCHABLE_VIEWS = new Set<AppView>([
  'browse',
  'favorites',
  'mine',
  'flags',
  'builder',
  'templates',
  'collections',
  'workflows',
  'packs',
]);

export default function App() {
  const [preferences, setPreferences] = useLocalStorage<Preferences>(
    STORAGE_KEY,
    readNormalizedPreferences,
    isPreferences,
  );
  const [snippets, setSnippets] = useLocalStorage<Snippet[]>(
    SNIPPETS_STORAGE_KEY,
    [],
    isSnippetList,
  );
  const [favorites, setFavorites] = useLocalStorage<string[]>(
    FAVORITES_STORAGE_KEY,
    migrateLegacyFavorites,
    isFavoriteList,
  );
  const [templates, setTemplates] = useLocalStorage<Template[]>(
    TEMPLATES_STORAGE_KEY,
    [],
    isTemplateList,
  );
  const [collections, setCollections] = useLocalStorage<Collection[]>(
    COLLECTIONS_STORAGE_KEY,
    [],
    isCollectionList,
  );
  const [workflows, setWorkflows] = useLocalStorage<Workflow[]>(
    WORKFLOWS_STORAGE_KEY,
    [],
    isWorkflowList,
  );
  const [searchHistory, setSearchHistory] = useLocalStorage<SearchEntry[]>(
    SEARCH_HISTORY_STORAGE_KEY,
    [],
    isSearchHistory,
  );
  const [usage, setUsage] = useLocalStorage<Record<string, number>>(
    USAGE_STORAGE_KEY,
    {},
    isUsageMap,
  );
  const [shell, setShell] = useLocalStorage<Shell>(SHELL_STORAGE_KEY, 'posix', isShell);
  const [route, navigateView] = useHashView();
  const view = route.view;
  const [searchInput, setSearchInput] = useState('');
  const query = useDebouncedValue(searchInput, 50);
  const [selectedManagers, setSelectedManagers] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorState>(null);
  const [addOpenRequest, setAddOpenRequest] = useState(0);
  const [panelOpenRequest, setPanelOpenRequest] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [builderRequest, setBuilderRequest] = useState<BuilderRequest | null>(null);
  const [templateDraft, setTemplateDraft] = useState<TemplateDraft | null>(null);
  const [collectionRequest, setCollectionRequest] = useState<CollectionRequest | null>(null);
  const lastRecordedSearch = useRef('');

  const packIdPreference = preferences.packId;
  const activePackId = resolvePackId(packs, packIdPreference);
  const activeOrdering = packs.find((pack) => pack.id === activePackId)?.ordering;
  const visibleCategories = categoriesInPack(categories, activePackId);
  const { verifiedFilter, preferredManagers } = preferences;
  const detailTask = route.detailId ? tasks.find((task) => task.id === route.detailId) : undefined;
  const taskView: ViewMode = view === 'favorites' || view === 'mine' ? view : 'browse';
  const isCommandView = view === 'browse' || view === 'favorites' || view === 'mine';
  const activeNav: RailItem = view === 'command' ? 'browse' : view;

  const result = useMemo(
    () =>
      selectTasks({
        filters: {
          view: taskView,
          query,
          managers: selectedManagers,
          category: selectedCategory,
          verifiedFilter,
          packId: activePackId,
        },
        managers,
        categories,
        packs,
        tasks,
        snippets,
        favorites,
        preferredManagers,
        usage,
      }),
    [
      taskView,
      query,
      selectedManagers,
      selectedCategory,
      verifiedFilter,
      preferredManagers,
      activePackId,
      snippets,
      favorites,
      usage,
    ],
  );

  const packStats = useMemo(
    () => statsForPacks(packs, tasks, categories, flags),
    [],
  );
  const backupExtras = useMemo<BackupExtras>(
    () => ({ templates, collections, workflows, searchHistory, usage }),
    [templates, collections, workflows, searchHistory, usage],
  );
  const favoriteEntries = useMemo(
    () => resolveFavorites(favorites, tasks, managers),
    [favorites],
  );
  const favoriteCount = favoriteEntries.length;
  const hasFilters =
    query.trim().length > 0 ||
    selectedManagers.length > 0 ||
    selectedCategory !== null ||
    preferences.verifiedFilter !== 'all';
  const title =
    view === 'command'
      ? (detailTask?.title ?? 'Command details')
      : VIEW_TITLES[view];

  useEffect(() => {
    const term = query.trim();
    if (term.length >= 2 && term !== lastRecordedSearch.current) {
      lastRecordedSearch.current = term;
      setSearchHistory((current) => recordSearch(current, term));
    }
  }, [query, setSearchHistory]);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent): void {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      // event.code is the physical key: Option+digit on macOS produces glyphs
      // such as "¡" in event.key, so key-based lookup silently fails there.
      const targets: Record<string, AppView> = {
        Digit1: 'browse',
        Digit2: 'favorites',
        Digit3: 'mine',
        Digit4: 'flags',
        Digit5: 'builder',
        Digit6: 'templates',
        Digit7: 'collections',
        Digit8: 'workflows',
        Digit9: 'packs',
        Digit0: 'settings',
      };
      const target = targets[event.code];
      if (!target) return;
      event.preventDefault();
      navigateView(target);
    }
    document.addEventListener('keydown', handleShortcut);
    return () => document.removeEventListener('keydown', handleShortcut);
  }, [navigateView]);

  const toggleManager = useCallback((id: string) => {
    setSelectedManagers((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }, []);
  const clearManagers = useCallback(() => setSelectedManagers([]), []);
  const selectCategory = useCallback((id: string | null) => setSelectedCategory(id), []);
  const clearFilters = useCallback(() => {
    setSearchInput('');
    setSelectedManagers([]);
    setSelectedCategory(null);
    setPreferences((current) => ({
      ...current,
      verifiedFilter: 'all',
    }));
  }, [setPreferences]);
  const navigateToView = useCallback(
    (next: AppView) => {
      if (next === 'browse') {
        clearFilters();
      } else if (next === 'mine') {
        setSelectedCategory(null);
      }
      navigateView(next);
    },
    [clearFilters, navigateView],
  );
  const navigate = useCallback((item: RailItem) => navigateToView(item), [navigateToView]);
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
  const activatePack = useCallback(
    (packId: string) => {
      selectPack(packId);
      navigateToView('browse');
    },
    [navigateToView, selectPack],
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

      setSnippets((current) => current.filter((candidate) => candidate.id !== id));
      if (editor?.mode === 'edit' && editor.snippet.id === id) setEditor(null);
      setNotice('Command deleted');
    },
    [editor, setSnippets, snippets],
  );
  const handleImport = useCallback(
    (data: UserData) => {
      setPreferences(data.preferences);
      setFavorites(data.favorites);
      setSnippets(data.snippets);
      setTemplates(data.templates ?? []);
      setCollections(data.collections ?? []);
      setWorkflows(data.workflows ?? []);
      setSearchHistory(data.searchHistory ?? []);
      setUsage(data.usage ?? {});
      setEditor(null);
      setNotice('Backup imported');
    },
    [
      setPreferences,
      setFavorites,
      setSnippets,
      setTemplates,
      setCollections,
      setWorkflows,
      setSearchHistory,
      setUsage,
    ],
  );
  const dismissNotice = useCallback(() => setNotice(null), []);
  const openDetails = useCallback(
    (id: string) => {
      setUsage((current) => recordUsage(current, id));
      navigateView('command', id);
    },
    [navigateView, setUsage],
  );
  const openBuilderFor = useCallback(
    (taskId: string, managerId: string) => {
      setBuilderRequest((current) => ({
        taskId,
        managerId,
        nonce: (current?.nonce ?? 0) + 1,
      }));
      navigateView('builder');
    },
    [navigateView],
  );
  const requestCollection = useCallback(
    (ref: string, itemTitle: string) => {
      setCollectionRequest((current) => ({
        ref,
        title: itemTitle,
        nonce: (current?.nonce ?? 0) + 1,
      }));
      navigateView('collections');
    },
    [navigateView],
  );
  const requestTemplate = useCallback(
    (command: string, itemTitle: string) => {
      setTemplateDraft((current) => ({
        command,
        title: itemTitle,
        nonce: (current?.nonce ?? 0) + 1,
      }));
      navigateView('templates');
    },
    [navigateView],
  );

  const renderResult = (item: TaskView) => {
    const snippet = item.snippet;
    if (item.kind === 'snippet' && snippet) {
      return preferences.view === 'list' ? (
        <SnippetListRow
          key={item.id}
          snippet={snippet}
          onEdit={() => editSnippet(snippet)}
          onDelete={() => deleteSnippet(snippet.id)}
        />
      ) : (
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
        onOpenDetails={openDetails}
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
        onOpenDetails={openDetails}
      />
    );
  };

  const filterBar = (
    <div className="flex min-w-0 max-w-full flex-col gap-2">
      <FilterChips
        managers={result.availableManagers}
        counts={result.managerCounts}
        allCount={result.allManagersCount}
        selected={selectedManagers}
        onToggle={toggleManager}
        onClear={clearManagers}
      />
      <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-4 gap-y-2">
        <VerifiedFilter value={preferences.verifiedFilter} onChange={setVerificationFilter} />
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
        <div className="ml-auto flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <SpeedInfo ordering={activeOrdering} />
          <SegmentedControl value={preferences.view} onChange={setViewMode} />
        </div>
      </div>
    </div>
  );

  const secondaryFilterBar = (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-body text-ink-2">
      <span className="font-medium text-ink">{title}</span>
      <span>Search and filters use only the bundled offline data.</span>
    </div>
  );

  const sidebarTop = (
    <div className="mb-5 border-b border-line pb-4">
      <PackSwitcher packs={packs} activePackId={activePackId} onSelect={selectPack} />
    </div>
  );

  const aside = isCommandView ? (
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
      extras={backupExtras}
      onImport={handleImport}
    />
  ) : undefined;

  function renderContent() {
    if (view === 'command') {
      if (!detailTask) {
        return (
          <EmptyPanel title="Command not found">
            This command is no longer in the bundled data.{' '}
            <button
              type="button"
              onClick={() => navigateToView('browse')}
              className="text-accent-ink underline decoration-line underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Back to commands
            </button>
          </EmptyPanel>
        );
      }
      return (
        <CommandDetail
          task={detailTask}
          managers={managers}
          shell={shell}
          ordering={orderingForTask(detailTask, categories, packs)}
          preferredManagers={preferredManagers}
          isFavorite={favorites.includes(taskFavoriteKey(detailTask.id))}
          onToggleFavorite={() => toggleTaskFavorite(detailTask.id)}
          onAddToCollection={requestCollection}
          onBuild={openBuilderFor}
          onShellChange={setShell}
          onBack={() => navigateToView('browse')}
        />
      );
    }

    if (view === 'flags') {
      return <FlagsView flags={flags} query={query} packs={packs} />;
    }
    if (view === 'builder') {
      return (
        <BuilderView
          key={builderRequest?.nonce ?? 0}
          tasks={tasks}
          managers={managers}
          categories={categories}
          packs={packs}
          shell={shell}
          query={query}
          request={builderRequest}
          onShellChange={setShell}
          onAddToCollection={requestCollection}
          onCreateTemplate={requestTemplate}
        />
      );
    }
    if (view === 'templates') {
      return (
        <TemplatesView
          key={templateDraft?.nonce ?? 0}
          templates={templates}
          onTemplatesChange={setTemplates}
          query={query}
          shell={shell}
          draft={templateDraft}
          onShellChange={setShell}
          onNotice={setNotice}
        />
      );
    }
    if (view === 'collections') {
      return (
        <CollectionsView
          key={collectionRequest?.nonce ?? 0}
          collections={collections}
          onCollectionsChange={setCollections}
          tasks={tasks}
          managers={managers}
          snippets={snippets}
          query={query}
          request={collectionRequest}
          onNotice={setNotice}
        />
      );
    }
    if (view === 'workflows') {
      return (
        <WorkflowsView
          workflows={workflows}
          onWorkflowsChange={setWorkflows}
          query={query}
          shell={shell}
          onShellChange={setShell}
          onNotice={setNotice}
        />
      );
    }
    if (view === 'packs') {
      return (
        <PacksView
          packs={packs}
          stats={packStats}
          activePackId={activePackId}
          query={query}
          onSelect={activatePack}
        />
      );
    }
    if (view === 'settings') {
      return (
        <SettingsView
          preferences={preferences}
          onPreferencesChange={setPreferences}
          managers={managers}
          packs={packs}
          activePackId={activePackId}
          onSelectPack={activatePack}
          shell={shell}
          onShellChange={setShell}
          searchHistory={searchHistory}
          usage={usage}
          favorites={favorites}
          snippets={snippets}
          backupExtras={backupExtras}
          onClearHistory={() => {
            setSearchHistory([]);
            setNotice('Search history cleared');
          }}
          onClearUsage={() => {
            setUsage({});
            setNotice('Usage history cleared');
          }}
          onImport={handleImport}
        />
      );
    }

    if (result.total === 0) {
      if (view === 'favorites' && favoriteCount === 0) {
        return (
          <div className="rounded-card border border-line bg-card px-6 py-14 text-center shadow-card">
            <h2 className="text-card-title font-semibold text-ink">Nothing starred yet</h2>
            <p className="mt-2 text-body text-ink-2">Tap the star on any task or command.</p>
          </div>
        );
      }
      if (view === 'mine' && snippets.length === 0) {
        return (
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
        );
      }
      if (preferences.verifiedFilter === 'verified' && view !== 'mine') {
        return (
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
        );
      }
      return <EmptyState onClear={clearFilters} />;
    }

    return (
      <div className="task-grid" data-view={preferences.view}>
        {result.tasks.map(renderResult)}
      </div>
    );
  }

  return (
    <PopoverProvider>
      <AppShell
        categories={visibleCategories}
        sidebarTop={sidebarTop}
        counts={result.categoryCounts}
        allCount={result.allCategoriesCount}
        selectedCategory={selectedCategory}
        onSelectCategory={selectCategory}
        activeNav={activeNav}
        onNavigate={navigate}
        onLogoClick={() => navigateToView('browse')}
        title={title}
        search={
          SEARCHABLE_VIEWS.has(view) ? (
            <SearchBar value={searchInput} onValueChange={setSearchInput} />
          ) : (
            <div />
          )
        }
        filters={isCommandView ? filterBar : secondaryFilterBar}
        viewSwitcher={<ViewSwitcher active={view} onNavigate={navigateToView} />}
        panelCount={favoriteCount}
        panelOpenRequest={panelOpenRequest}
        onOpenPanel={openPanel}
        actions={
          isCommandView ? (
            <button
              type="button"
              data-testid="favorites-pill"
              onClick={() => navigateToView(view === 'favorites' ? 'browse' : 'favorites')}
              aria-pressed={view === 'favorites'}
              className={`hidden h-12 items-center gap-2 rounded-full px-5 text-chip font-semibold transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink panel:inline-flex ${
                view === 'favorites' ? 'bg-accent-soft text-ink' : 'bg-ink text-on-solid'
              }`}
            >
              <span>Favorites</span>
              <span className="tabular-nums">{favoriteCount}</span>
            </button>
          ) : undefined
        }
        aside={aside}
      >
        {renderContent()}
      </AppShell>
      {notice && <Notice message={notice} onDismiss={dismissNotice} />}
    </PopoverProvider>
  );
}

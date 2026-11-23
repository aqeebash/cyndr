import type { Category, Manager, Pack, PackOrdering, Task, Variant } from '../data/types';
import {
  buildIndex,
  buildSnippetIndex,
  search,
  searchSnippets,
} from '../search';
import { sortVariants } from '../search/ranking';
import { ALL_PACKS_ID, orderingForTask, packIdForTask } from './packs';
import type { VerifiedFilter } from './preferences';
import { parseFavoriteKey } from './favorites';
import { MY_COMMANDS_CATEGORY, type Snippet } from './snippets';

export type ViewMode = 'browse' | 'favorites' | 'mine';

export interface Filters {
  view: ViewMode;
  query: string;
  /** Selected manager ids; empty (or all ids) means no manager filter. */
  managers: string[];
  /** null means all categories. */
  category: string | null;
  verifiedFilter: VerifiedFilter;
  /** Active pack id. Ignored while searching so results come from all packs. */
  packId: string;
}

export interface TaskView {
  id: string;
  kind: 'task' | 'snippet';
  title: string;
  description: string;
  category: string;
  verified: boolean;
  verifiedOn?: string;
  packId: string;
  ordering: PackOrdering;
  /** Already filtered by managers and sorted by the active pack's ordering. */
  variants: Variant[];
  task?: Task;
  snippet?: Snippet;
}

export interface SelectorInput {
  filters: Filters;
  managers: Manager[];
  categories: Category[];
  packs: Pack[];
  tasks: Task[];
  snippets: Snippet[];
  favorites: string[];
  preferredManagers?: string[];
  /** Task ids the user has opened recently; a small ranking signal only. */
  usage?: Record<string, number>;
}

export interface SelectorResult {
  tasks: TaskView[];
  total: number;
  /** Managers that actually have variants in the visible tasks (for the filter chips). */
  availableManagers: Manager[];
  managerCounts: Record<string, number>;
  allManagersCount: number;
  categoryCounts: Record<string, number>;
  allCategoriesCount: number;
}

function toTaskView(
  task: Task,
  categories: Category[],
  packs: Pack[],
): TaskView {
  return {
    id: task.id,
    kind: 'task',
    title: task.title,
    description: task.description,
    category: task.category,
    verified: task.verified,
    verifiedOn: task.verifiedOn,
    packId: packIdForTask(task, categories),
    ordering: orderingForTask(task, categories, packs),
    variants: [...task.variants],
    task,
  };
}

function toSnippetView(snippet: Snippet): TaskView {
  return {
    id: snippet.id,
    kind: 'snippet',
    title: snippet.title,
    description: snippet.note ?? '',
    category: MY_COMMANDS_CATEGORY.id,
    verified: true,
    packId: '',
    ordering: 'speed',
    variants: [],
    snippet,
  };
}

function effectiveManagers(selected: string[], managers: Manager[]): string[] {
  const allSelected = managers.length > 0 && managers.every((manager) => selected.includes(manager.id));
  return allSelected ? [] : selected;
}

/** 1. Scope by view. */
function scopeViews(input: SelectorInput): TaskView[] {
  const builtIns = input.tasks.map((task) => toTaskView(task, input.categories, input.packs));
  const userViews = input.snippets.map(toSnippetView);

  if (input.filters.view === 'mine') return userViews;
  if (input.filters.view === 'browse') return [...builtIns, ...userViews];

  const taskById = new Map(input.tasks.map((task) => [task.id, task]));
  const views: TaskView[] = [];
  const seen = new Set<string>();

  for (const key of input.favorites) {
    const parsed = parseFavoriteKey(key);
    if (!parsed || seen.has(key)) continue;

    const task = taskById.get(parsed.taskId);
    if (!task) continue;

    if (parsed.kind === 'task') {
      seen.add(key);
      views.push(toTaskView(task, input.categories, input.packs));
      continue;
    }

    const variant = task.variants.find((candidate) => candidate.manager === parsed.managerId);
    if (!variant) continue;

    seen.add(key);
    views.push({ ...toTaskView(task, input.categories, input.packs), id: key, variants: [variant] });
  }

  return views;
}

/** 2. Verified filter. User snippets are always kept. */
function applyVerified(views: TaskView[], filter: VerifiedFilter): TaskView[] {
  if (filter === 'all') return views;

  return views.filter(
    (view) =>
      view.kind === 'snippet' || (filter === 'verified' ? view.verified : !view.verified),
  );
}

/** 3. Pack. Search is universal across packs; browsing stays scoped to the active pack. */
function applyPack(views: TaskView[], packId: string, query: string): TaskView[] {
  if (!packId || packId === ALL_PACKS_ID || query.trim().length > 0) return views;
  return views.filter((view) => view.kind === 'snippet' || view.packId === packId);
}

/** 4. Category. */
function applyCategory(views: TaskView[], category: string | null): TaskView[] {
  if (!category) return views;
  return views.filter((view) => view.category === category);
}

function categoryOrder(id: string, categories: Category[]): number {
  const known = categories.find((category) => category.id === id);
  if (known) return known.order;
  return id === MY_COMMANDS_CATEGORY.id ? MY_COMMANDS_CATEGORY.order : Number.MAX_SAFE_INTEGER;
}

function orderByCategory(views: TaskView[], categories: Category[]): TaskView[] {
  return views
    .map((view, index) => ({ view, index }))
    .sort(
      (left, right) =>
        categoryOrder(left.view.category, categories) -
          categoryOrder(right.view.category, categories) ||
        left.index - right.index,
    )
    .map(({ view }) => view);
}

interface SearchIndexes {
  tasks: Task[];
  snippets: Snippet[];
  taskIndex: ReturnType<typeof buildIndex>;
  snippetIndex: ReturnType<typeof buildSnippetIndex>;
}

interface CachedIndexes {
  key: string;
  taskSource: Task[];
  snippetSource: Snippet[];
  indexes: SearchIndexes;
}

/**
 * Search indexes are rebuilt only when the underlying datasets or filters change,
 * not on every keystroke. Entries are keyed by array identity so edits/snippets
 * that replace an array always get a fresh index.
 */
const indexCache: CachedIndexes[] = [];
const identities = new WeakMap<object, number>();
let nextIdentity = 1;

function identity(value: object): number {
  let id = identities.get(value);
  if (id === undefined) {
    id = nextIdentity++;
    identities.set(value, id);
  }
  return id;
}

function getIndexes(input: SelectorInput, views: TaskView[], categoryApplied: boolean): SearchIndexes {
  const key = [
    input.filters.view,
    input.filters.verifiedFilter,
    input.filters.packId,
    categoryApplied ? input.filters.category ?? '' : '-',
    identity(input.tasks),
    identity(input.snippets),
    identity(input.favorites),
  ].join('|');

  const cached = indexCache.find(
    (entry) =>
      entry.key === key &&
      entry.taskSource === input.tasks &&
      entry.snippetSource === input.snippets,
  );
  if (cached) return cached.indexes;

  const tasks: Task[] = [];
  const seenTaskIds = new Set<string>();
  const snippets: Snippet[] = [];
  const seenSnippetIds = new Set<string>();

  for (const view of views) {
    if (view.task && !seenTaskIds.has(view.task.id)) {
      seenTaskIds.add(view.task.id);
      tasks.push(view.task);
    }
    if (view.snippet && !seenSnippetIds.has(view.snippet.id)) {
      seenSnippetIds.add(view.snippet.id);
      snippets.push(view.snippet);
    }
  }

  const indexes: SearchIndexes = {
    tasks,
    snippets,
    taskIndex: buildIndex(tasks),
    snippetIndex: buildSnippetIndex(snippets),
  };
  indexCache.push({ key, taskSource: input.tasks, snippetSource: input.snippets, indexes });
  if (indexCache.length > 4) indexCache.shift();
  return indexes;
}

/** 5. Search (MiniSearch ranks); snippets keep their own relevance order. */
function applySearch(
  views: TaskView[],
  query: string,
  categories: Category[],
  signals: { favorites: string[]; usage: Record<string, number> },
  getIndexes: () => SearchIndexes,
): TaskView[] {
  if (query.trim().length === 0) return orderByCategory(views, categories);

  const indexes = getIndexes();
  const taskRanks = new Map(
    search(query, {
      tasks: indexes.tasks,
      categories,
      signals,
      index: indexes.taskIndex,
    }).map((task, rank) => [task.id, rank]),
  );
  const snippetRanks = new Map(
    searchSnippets(query, indexes.snippets, indexes.snippetIndex).map((snippet, rank) => [
      snippet.id,
      rank,
    ]),
  );

  return views
    .map((view, index) => ({
      view,
      index,
      rank:
        view.kind === 'snippet'
          ? snippetRanks.get(view.id)
          : taskRanks.get(view.task?.id ?? view.id),
    }))
    .filter((entry): entry is { view: TaskView; index: number; rank: number } =>
      entry.rank !== undefined,
    )
    .sort((left, right) => left.rank - right.rank || left.index - right.index)
    .map(({ view }) => view);
}

/** 6. Managers: keep only selected variants and drop tasks with none left. */
function applyManagers(views: TaskView[], selected: string[]): TaskView[] {
  if (selected.length === 0) return views;

  const ids = new Set(selected);
  return views.flatMap((view) => {
    if (view.kind === 'snippet') return [];
    const variants = view.variants.filter((variant) => ids.has(variant.manager));
    return variants.length > 0 ? [{ ...view, variants }] : [];
  });
}

function sortAllVariants(
  views: TaskView[],
  managers: Manager[],
  preferredManagers: string[],
): TaskView[] {
  return views.map((view) => ({
    ...view,
    variants: sortVariants(view.variants, managers, preferredManagers, view.ordering),
  }));
}

function managerCountsFor(views: TaskView[]): Record<string, number> {
  const counts: Record<string, number> = {};

  for (const view of views) {
    if (view.kind !== 'task') continue;
    for (const id of new Set(view.variants.map((variant) => variant.manager))) {
      counts[id] = (counts[id] ?? 0) + 1;
    }
  }

  return counts;
}

/**
 * Single source of truth for results and every count shown in the UI.
 * Pipeline: view -> verified -> pack -> category -> search -> managers.
 */
export function selectTasks(input: SelectorInput): SelectorResult {
  const scoped = scopeViews(input);
  const verified = applyVerified(scoped, input.filters.verifiedFilter);
  const packed = applyPack(verified, input.filters.packId, input.filters.query);
  const signals = { favorites: input.favorites, usage: input.usage ?? {} };
  const searchedWithoutCategory = applySearch(
    packed,
    input.filters.query,
    input.categories,
    signals,
    () => getIndexes(input, packed, false),
  );
  const withCategory = input.filters.category
    ? applyCategory(packed, input.filters.category)
    : undefined;
  const searched = withCategory
    ? applySearch(withCategory, input.filters.query, input.categories, signals, () =>
        getIndexes(input, withCategory, true),
      )
    : searchedWithoutCategory;

  const allManagers = input.managers;
  const selectedManagers = effectiveManagers(input.filters.managers, allManagers);
  const availableManagers = [
    ...new Set(searched.flatMap((view) => view.variants.map((variant) => variant.manager))),
  ].flatMap((id) => {
    const manager = allManagers.find((candidate) => candidate.id === id);
    return manager ? [manager] : [];
  });
  const managerCounts = managerCountsFor(searched);

  // Category counts must ignore the category filter itself.
  const categoryBase = applyManagers(searchedWithoutCategory, selectedManagers);
  const categoryCounts: Record<string, number> = {};
  for (const category of input.categories) {
    categoryCounts[category.id] = categoryBase.filter(
      (view) => view.category === category.id,
    ).length;
  }

  const tasks = sortAllVariants(
    applyManagers(searched, selectedManagers),
    allManagers,
    input.preferredManagers ?? [],
  );

  return {
    tasks,
    total: tasks.length,
    availableManagers,
    managerCounts,
    allManagersCount: searched.length,
    categoryCounts,
    allCategoriesCount: categoryBase.length,
  };
}

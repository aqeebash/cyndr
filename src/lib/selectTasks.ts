import type { Category, Manager, Task, Variant } from '../data/types';
import { search, searchSnippets } from '../search';
import { sortVariants } from '../search/ranking';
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
  verifiedOnly: boolean;
}

export interface TaskView {
  id: string;
  kind: 'task' | 'snippet';
  title: string;
  description: string;
  category: string;
  verified: boolean;
  /** Already filtered by managers and sorted by typical speed. */
  variants: Variant[];
  task?: Task;
  snippet?: Snippet;
}

export interface SelectorInput {
  filters: Filters;
  managers: Manager[];
  categories: Category[];
  tasks: Task[];
  snippets: Snippet[];
  favorites: string[];
  preferredManagers?: string[];
}

export interface SelectorResult {
  tasks: TaskView[];
  total: number;
  managerCounts: Record<string, number>;
  allManagersCount: number;
  categoryCounts: Record<string, number>;
  allCategoriesCount: number;
}

function toTaskView(task: Task): TaskView {
  return {
    id: task.id,
    kind: 'task',
    title: task.title,
    description: task.description,
    category: task.category,
    verified: task.verified,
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
  const builtIns = input.tasks.map(toTaskView);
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
      views.push(toTaskView(task));
      continue;
    }

    const variant = task.variants.find((candidate) => candidate.manager === parsed.managerId);
    if (!variant) continue;

    seen.add(key);
    views.push({ ...toTaskView(task), id: key, variants: [variant] });
  }

  return views;
}

/** 2. Verified only. User snippets are always kept. */
function applyVerified(views: TaskView[], verifiedOnly: boolean): TaskView[] {
  if (!verifiedOnly) return views;
  return views.filter((view) => view.kind === 'snippet' || view.verified);
}

/** 3. Category. */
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

/** 4. Search (MiniSearch ranks); snippets keep their own relevance order. */
function applySearch(
  views: TaskView[],
  query: string,
  categories: Category[],
): TaskView[] {
  if (query.trim().length === 0) return orderByCategory(views, categories);

  const tasksForIndex: Task[] = [];
  const seenTaskIds = new Set<string>();
  const snippetsForIndex: Snippet[] = [];
  const seenSnippetIds = new Set<string>();

  for (const view of views) {
    if (view.task && !seenTaskIds.has(view.task.id)) {
      seenTaskIds.add(view.task.id);
      tasksForIndex.push(view.task);
    }
    if (view.snippet && !seenSnippetIds.has(view.snippet.id)) {
      seenSnippetIds.add(view.snippet.id);
      snippetsForIndex.push(view.snippet);
    }
  }

  const taskRanks = new Map(
    search(query, { tasks: tasksForIndex, categories }).map((task, rank) => [task.id, rank]),
  );
  const snippetRanks = new Map(
    searchSnippets(query, snippetsForIndex).map((snippet, rank) => [snippet.id, rank]),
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

/** 5. Managers: keep only selected variants and drop tasks with none left. */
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
    variants: sortVariants(view.variants, managers, preferredManagers),
  }));
}

/**
 * Single source of truth for results and every count shown in the UI.
 * The pipeline is: view -> verifiedOnly -> category -> search -> managers.
 */
export function selectTasks(input: SelectorInput): SelectorResult {
  const selectedManagers = effectiveManagers(
    input.filters.managers,
    input.managers,
  );
  const scoped = scopeViews(input);
  const verified = applyVerified(scoped, input.filters.verifiedOnly);
  const withCategory = applyCategory(verified, input.filters.category);
  const searched = applySearch(withCategory, input.filters.query, input.categories);
  // Category counts must ignore the category filter itself.
  const searchedWithoutCategory = applySearch(verified, input.filters.query, input.categories);

  const managerCounts: Record<string, number> = {};
  for (const manager of input.managers) {
    managerCounts[manager.id] = searched.filter(
      (view) =>
        view.kind === 'task' && view.variants.some((variant) => variant.manager === manager.id),
    ).length;
  }

  const categoryBase = applyManagers(searchedWithoutCategory, selectedManagers);
  const categoryCounts: Record<string, number> = {};
  for (const category of input.categories) {
    categoryCounts[category.id] = categoryBase.filter(
      (view) => view.category === category.id,
    ).length;
  }

  const tasks = sortAllVariants(
    applyManagers(searched, selectedManagers),
    input.managers,
    input.preferredManagers ?? [],
  );

  return {
    tasks,
    total: tasks.length,
    managerCounts,
    allManagersCount: searched.length,
    categoryCounts,
    allCategoriesCount: categoryBase.length,
  };
}

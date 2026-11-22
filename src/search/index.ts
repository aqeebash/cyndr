import MiniSearch from 'minisearch';
import { categories, tasks as bundledTasks } from '../data';
import type { Category, Task } from '../data/types';
import { MY_COMMANDS_CATEGORY_ID, type Snippet } from '../lib/snippets';

export interface SearchDocument {
  id: string;
  title: string;
  description: string;
  tags: string;
  aliases: string;
  commands: string;
}

export interface SearchOptions {
  /** Keep only tasks that have a variant for at least one of these manager ids. */
  managers?: string[];
  /** Keep only tasks in this category. */
  category?: string;
  /** Injectable so callers and tests can search datasets other than the bundled one. */
  tasks?: Task[];
  categories?: Category[];
  index?: MiniSearch<SearchDocument>;
}

export type SearchResult = { kind: 'task'; task: Task } | { kind: 'snippet'; snippet: Snippet };

export interface SearchAllOptions extends SearchOptions {
  snippets?: Snippet[];
}

interface SnippetSearchDocument {
  id: string;
  title: string;
  command: string;
  note: string;
  tags: string;
}

const SEARCH_FIELDS = ['title', 'description', 'tags', 'aliases', 'commands'] as const;

const BOOSTS = {
  title: 5,
  aliases: 4,
  tags: 2,
  description: 1,
  commands: 1,
} as const;

const SNIPPET_FIELDS = ['title', 'command', 'note', 'tags'] as const;

const SNIPPET_BOOSTS = {
  title: 5,
  tags: 2,
  command: 2,
  note: 1,
} as const;

const tokenize = (text: string): string[] => text.split(/[\s\-_/.,:()+]+/).filter(Boolean);
const fuzzy = (term: string): false | number => {
  if (term.length <= 2) return false;
  if (term.length <= 4) return 0.1;
  return 0.2;
};

export function toSearchDocument(task: Task): SearchDocument {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    tags: task.tags.join(' '),
    aliases: task.aliases.join(' '),
    commands: task.variants.map((variant) => variant.command).join(' '),
  };
}

function toSnippetDocument(snippet: Snippet): SnippetSearchDocument {
  return {
    id: snippet.id,
    title: snippet.title,
    command: snippet.command,
    note: snippet.note ?? '',
    tags: snippet.tags.join(' '),
  };
}

export function buildIndex(tasks: Task[]): MiniSearch<SearchDocument> {
  const index = new MiniSearch<SearchDocument>({
    idField: 'id',
    fields: [...SEARCH_FIELDS],
    tokenize,
    processTerm: (term) => term.toLowerCase(),
    searchOptions: { boost: { ...BOOSTS }, prefix: true, fuzzy, combineWith: 'OR' },
  });

  index.addAll(tasks.map(toSearchDocument));

  return index;
}

function buildSnippetIndex(snippets: Snippet[]): MiniSearch<SnippetSearchDocument> {
  const index = new MiniSearch<SnippetSearchDocument>({
    idField: 'id',
    fields: [...SNIPPET_FIELDS],
    tokenize,
    processTerm: (term) => term.toLowerCase(),
    searchOptions: { boost: { ...SNIPPET_BOOSTS }, prefix: true, fuzzy, combineWith: 'OR' },
  });

  index.addAll(snippets.map(toSnippetDocument));

  return index;
}

function inCategoryOrder(tasks: Task[], allCategories: Category[]): Task[] {
  const order = new Map(allCategories.map((category) => [category.id, category.order]));
  const last = Number.MAX_SAFE_INTEGER;

  return [...tasks].sort(
    (left, right) => (order.get(left.category) ?? last) - (order.get(right.category) ?? last),
  );
}

const bundledIndex = buildIndex(bundledTasks);

export function search(query: string, options: SearchOptions = {}): Task[] {
  const sourceTasks = options.tasks ?? bundledTasks;
  const sourceCategories = options.categories ?? categories;
  const managerIds =
    options.managers && options.managers.length > 0 ? new Set(options.managers) : undefined;

  const candidates = sourceTasks.filter(
    (task) =>
      (!options.category || task.category === options.category) &&
      (!managerIds || task.variants.some((variant) => managerIds.has(variant.manager))),
  );

  if (query.trim().length === 0) {
    return inCategoryOrder(candidates, sourceCategories);
  }

  const index = options.index ?? (options.tasks ? buildIndex(sourceTasks) : bundledIndex);
  const ranks = new Map(
    index.search(query.trim()).map((result, rank) => [String(result.id), rank]),
  );

  return candidates
    .filter((task) => ranks.has(task.id))
    .sort((left, right) => (ranks.get(left.id) ?? 0) - (ranks.get(right.id) ?? 0));
}

export function searchSnippets(query: string, snippets: Snippet[]): Snippet[] {
  if (query.trim().length === 0) {
    return [...snippets].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  }

  const ranks = new Map(
    buildSnippetIndex(snippets)
      .search(query.trim())
      .map((result, rank) => [String(result.id), rank]),
  );

  return snippets
    .filter((snippet) => ranks.has(snippet.id))
    .sort((left, right) => (ranks.get(left.id) ?? 0) - (ranks.get(right.id) ?? 0));
}

/** Searches bundled tasks and user snippets together, with tasks first in each result list. */
export function searchAll(query: string, options: SearchAllOptions = {}): SearchResult[] {
  const hasManagerFilter = Boolean(options.managers && options.managers.length > 0);
  const includeSnippets =
    !hasManagerFilter && (!options.category || options.category === MY_COMMANDS_CATEGORY_ID);

  const tasks = search(query, options).map((task): SearchResult => ({ kind: 'task', task }));
  const snippets = includeSnippets
    ? searchSnippets(query, options.snippets ?? []).map((snippet): SearchResult => ({
        kind: 'snippet',
        snippet,
      }))
    : [];

  return [...tasks, ...snippets];
}

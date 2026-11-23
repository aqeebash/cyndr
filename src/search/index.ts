import MiniSearch from 'minisearch';
import { categories, flags as bundledFlags, managers, tasks as bundledTasks } from '../data';
import type { Category, Flag, Task } from '../data/types';
import { taskFavoriteKey } from '../lib/favorites';
import { MY_COMMANDS_CATEGORY_ID, type Snippet } from '../lib/snippets';

export interface SearchDocument {
  id: string;
  title: string;
  name: string;
  description: string;
  tags: string;
  aliases: string;
  commands: string;
  syntax: string;
  flags: string;
  technology: string;
  category: string;
}

export interface SearchSignals {
  /** Favorite keys are a small relevance boost, never a replacement for an exact match. */
  favorites?: string[];
  usage?: Record<string, number>;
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
  signals?: SearchSignals;
}

export type SearchResult = { kind: 'task'; task: Task } | { kind: 'snippet'; snippet: Snippet };

export interface SearchAllOptions extends SearchOptions {
  snippets?: Snippet[];
}

export interface SnippetSearchDocument {
  id: string;
  title: string;
  command: string;
  note: string;
  tags: string;
}

const SEARCH_FIELDS = [
  'title',
  'name',
  'description',
  'tags',
  'aliases',
  'commands',
  'syntax',
  'flags',
  'technology',
  'category',
] as const;

const BOOSTS = {
  title: 5,
  name: 5,
  aliases: 4,
  flags: 3,
  tags: 2,
  technology: 2,
  category: 2,
  description: 1,
  commands: 1,
  syntax: 1,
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
  const managerNames = new Set<string>();
  for (const variant of task.variants) {
    managerNames.add(variant.manager);
    const manager = managers.find((candidate) => candidate.id === variant.manager);
    if (manager) managerNames.add(manager.name);
  }

  return {
    id: task.id,
    title: task.title,
    name: task.name ?? '',
    description: task.description,
    tags: [...task.tags, ...(task.variants.flatMap((variant) => variant.tags) ?? [])].join(' '),
    aliases: [...task.aliases, ...(task.variants.flatMap((variant) => variant.aliases) ?? [])].join(' '),
    commands: task.variants.map((variant) => variant.command).join(' '),
    syntax: [task.syntax, ...task.variants.map((variant) => variant.syntax)].filter(Boolean).join(' '),
    flags: task.variants
      .flatMap((variant) => (variant.options ?? []).flatMap((option) => [option.token ?? '', option.label]))
      .filter(Boolean)
      .join(' '),
    technology: [...managerNames].join(' '),
    category: task.category,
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

export function buildSnippetIndex(snippets: Snippet[]): MiniSearch<SnippetSearchDocument> {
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

let bundledIndex: MiniSearch<SearchDocument> | undefined;

/** Built on first use: no-options searches are used by tests, not by the app's startup path. */
function getBundledIndex(): MiniSearch<SearchDocument> {
  bundledIndex ??= buildIndex(bundledTasks);
  return bundledIndex;
}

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

  const index = options.index ?? (options.tasks ? buildIndex(sourceTasks) : getBundledIndex());
  const ranks = new Map(
    index.search(query.trim()).map((result, rank) => [String(result.id), rank]),
  );

  const normalized = query.trim().toLowerCase();
  const score = (task: Task): number => {
    let value = ranks.get(task.id) ?? 0;
    const favorites = options.signals?.favorites ?? [];
    const usage = options.signals?.usage ?? {};

    // Exact signals are much stronger than popularity; usage is capped so it can never
    // pull a weak match above an exact name, flag or task match.
    if (task.title.toLowerCase() === normalized || task.name?.toLowerCase() === normalized) value -= 10;
    if (task.aliases.some((alias) => alias.toLowerCase() === normalized)) value -= 8;
    if (task.variants.some((variant) =>
      (variant.options ?? []).some((option) => option.token?.toLowerCase() === normalized),
    )) {
      value -= 6;
    }
    if (favorites.includes(taskFavoriteKey(task.id))) value -= 2;
    value -= Math.min(1, (usage[task.id] ?? 0) / 20);
    return value;
  };

  return candidates.filter((task) => ranks.has(task.id)).sort((left, right) => score(left) - score(right));
}

export function searchSnippets(
  query: string,
  snippets: Snippet[],
  index?: MiniSearch<SnippetSearchDocument>,
): Snippet[] {
  if (query.trim().length === 0) {
    return [...snippets].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  }

  const ranks = new Map(
    (index ?? buildSnippetIndex(snippets))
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

interface NamedDocument {
  id: string;
  title: string;
  description?: string;
  tags: string | string[];
}

function toNamedDocument<T extends NamedDocument>(item: T): T & { tags: string } {
  return { ...item, tags: Array.isArray(item.tags) ? item.tags.join(' ') : item.tags };
}

function buildNamedIndex<T extends NamedDocument>(items: T[]): MiniSearch<T & { tags: string }> {
  const documents = items.map(toNamedDocument);
  const index = new MiniSearch<T & { tags: string }>({
    idField: 'id',
    fields: ['title', 'description', 'tags'],
    tokenize,
    processTerm: (term) => term.toLowerCase(),
    searchOptions: { boost: { title: 5, tags: 2, description: 1 }, prefix: true, fuzzy, combineWith: 'OR' },
  });
  index.addAll(documents);
  return index;
}

/** Generic local search for user collections, templates and workflows. */
export function searchNamed<T extends NamedDocument>(items: T[], query: string): T[] {
  if (query.trim().length === 0) return [...items];
  const ranks = new Map(
    buildNamedIndex(items)
      .search(query.trim())
      .map((result, rank) => [String(result.id), rank]),
  );
  return items.filter((item) => ranks.has(item.id)).sort((left, right) =>
    (ranks.get(left.id) ?? 0) - (ranks.get(right.id) ?? 0),
  );
}

function flagToDocument(flag: Flag): NamedDocument {
  return {
    id: flag.id,
    title: [flag.short, flag.long, ...(flag.aliases ?? [])].filter(Boolean).join(' '),
    description: flag.description,
    tags: [flag.pack, ...flag.commands, ...(flag.acceptedValues ?? [])].join(' '),
  };
}

export interface FlagSearchOptions {
  flags?: Flag[];
  pack?: string;
  command?: string;
}

/** Flags are searchable independently of the command they belong to. */
export function searchFlags(query: string, options: FlagSearchOptions = {}): Flag[] {
  const source = options.flags ?? bundledFlags;
  const filtered = source.filter(
    (flag) =>
      (!options.pack || flag.pack === options.pack) &&
      (!options.command || flag.commands.includes(options.command)),
  );
  if (query.trim().length === 0) return filtered;

  const documents = filtered.map(flagToDocument);
  const ranks = new Map(
    buildNamedIndex(documents)
      .search(query.trim())
      .map((result, rank) => [String(result.id), rank]),
  );
  return filtered
    .filter((flag) => ranks.has(flag.id))
    .sort((left, right) => (ranks.get(left.id) ?? 0) - (ranks.get(right.id) ?? 0));
}

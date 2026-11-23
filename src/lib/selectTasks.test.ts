import { describe, expect, it } from 'vitest';
import { packs as seedPacks, tasks as seedTasks } from '../data';
import type { Category, Manager, Pack, Task } from '../data/types';
import type { Snippet } from './snippets';
import { selectTasks, type Filters, type SelectorInput } from './selectTasks';

const managers: Manager[] = [
  { id: 'bun', name: 'Bun', kind: 'runtime', runner: 'bunx', speedRank: 1, website: '', packs: ['js'] },
  { id: 'pnpm', name: 'pnpm', kind: 'package-manager', runner: 'pnpm dlx', speedRank: 2, website: '', packs: ['js'] },
  { id: 'yarn', name: 'Yarn', kind: 'package-manager', runner: 'yarn dlx', speedRank: 3, website: '', packs: ['js'] },
  { id: 'npm', name: 'npm', kind: 'package-manager', runner: 'npx', speedRank: 4, website: '', packs: ['js'] },
  { id: 'node', name: 'Node.js', kind: 'runtime', runner: null, speedRank: 5, website: '', packs: ['node'] },
];

const categories: Category[] = [
  { id: 'install', name: 'Install', description: '', icon: 'download', order: 1, pack: 'js' },
  { id: 'cache', name: 'Cache', description: '', icon: 'trash-2', order: 2, pack: 'js' },
  { id: 'node', name: 'Node', description: '', icon: 'hexagon', order: 3, pack: 'node' },
];

const packs: Pack[] = [
  { id: 'js', name: 'JavaScript', description: '', ordering: 'speed', default: true },
  { id: 'node', name: 'Node.js versions', description: '', ordering: 'listed' },
];

function task(
  id: string,
  category: string,
  verified: boolean,
  variants: Array<[string, string]>,
  title = id,
  description = `Description for ${id}`,
): Task {
  return {
    id,
    category,
    title,
    description,
    tags: [],
    aliases: [],
    verified,
    verifiedOn: verified ? '2026-11-20' : undefined,
    variants: variants.map(([manager, command]) => ({ manager, command })),
  };
}

const fixtureTasks: Task[] = [
  task('t1', 'install', true, [['npm', 'npm install'], ['bun', 'bun install']], 'Install project dependencies'),
  task('t2', 'cache', true, [['npm', 'npm cache clean'], ['pnpm', 'pnpm store prune']], 'Clear the cache'),
  task('t3', 'install', false, [['pnpm', 'pnpm install --frozen-lockfile']], 'Install from lockfile'),
  task('t4', 'cache', false, [['bun', 'bun pm cache rm']], 'Remove cached packages'),
  task('t5', 'install', false, [['npm', 'npm ci'], ['pnpm', 'pnpm ci'], ['bun', 'bun ci']], 'Continuous integration install'),
  task('t6', 'node', true, [['node', 'node --version'], ['npm', 'npm exec node']], 'Check the Node version with fnm'),
  task('t7', 'node', false, [['node', 'node --watch app.js']], 'Watch a Node script'),
];

const snippet: Snippet = {
  id: 's1',
  title: 'My local command',
  command: 'my-cli run',
  note: 'A snippet',
  tags: ['local'],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const baseFilters: Filters = {
  view: 'browse',
  query: '',
  managers: [],
  category: null,
  verifiedFilter: 'all',
  packId: 'js',
};

function select(
  filters: Partial<Filters> = {},
  overrides: Partial<SelectorInput> = {},
) {
  return selectTasks({
    filters: { ...baseFilters, ...filters },
    managers,
    categories,
    packs,
    tasks: fixtureTasks,
    snippets: [snippet],
    favorites: [],
    ...overrides,
  });
}

describe('selectTasks', () => {
  it('rebuilds search results when the snippets array is replaced', () => {
    const originalSnippets = [snippet];
    const edited = {
      ...snippet,
      title: 'unrelated title',
      command: 'totally-other-tool run',
    };
    const editedSnippets = [edited];

    expect(select({ query: 'my-cli' }, { snippets: originalSnippets }).tasks).toContainEqual(
      expect.objectContaining({ id: snippet.id }),
    );
    expect(select({ query: 'my-cli' }, { snippets: editedSnippets }).tasks).not.toContainEqual(
      expect.objectContaining({ id: snippet.id }),
    );
    expect(
      select({ query: 'unrelated title' }, { snippets: editedSnippets }).tasks,
    ).toContainEqual(expect.objectContaining({ id: snippet.id }));
  });

  it('1. agrees on the unfiltered total across all three "All" counts', () => {
    const result = select();

    expect(result.total).toBe(6);
    expect(result.allManagersCount).toBe(6);
    expect(result.allCategoriesCount).toBe(6);
  });

  it('2. keeps only selected-manager variants (OR) and treats [] as all', () => {
    const npm = select({ managers: ['npm'] });

    expect(npm.tasks.map((item) => item.id)).toEqual(['t1', 't5', 't2']);
    expect(npm.tasks.every((item) => item.variants.every((variant) => variant.manager === 'npm'))).toBe(true);

    const union = select({ managers: ['npm', 'pnpm'] });
    expect(union.tasks.map((item) => item.id)).toEqual(['t1', 't3', 't5', 't2']);
    expect(union.tasks.every((item) => item.variants.every((variant) => ['npm', 'pnpm'].includes(variant.manager)))).toBe(true);

    expect(select({ managers: [] }).total).toBe(6);
    expect(select({ managers: managers.map((manager) => manager.id) }).total).toBe(6);
  });

  it('3. computes manager and category counts without their own filter', () => {
    const unfiltered = select();
    const managerFiltered = select({ managers: ['npm'] });

    expect(managerFiltered.managerCounts).toEqual(unfiltered.managerCounts);
    expect(managerFiltered.managerCounts.npm).toBe(3);
    expect(managerFiltered.allManagersCount).toBe(6);

    const categoryFiltered = select({ category: 'install' });
    expect(categoryFiltered.categoryCounts).toEqual(unfiltered.categoryCounts);
    expect(categoryFiltered.categoryCounts.cache).toBe(2);
    expect(categoryFiltered.allCategoriesCount).toBe(6);
    expect(categoryFiltered.total).toBe(3);
  });

  it('4. composes query, category, managers and the verified filter', () => {
    const result = select({
      query: 'cache',
      category: 'cache',
      managers: ['npm'],
      verifiedFilter: 'verified',
    });

    expect(result.tasks.map((item) => item.id)).toEqual(['t2']);
    expect(result.tasks[0]?.variants.map((variant) => variant.manager)).toEqual(['npm']);
  });

  it('5. keeps snippets in every verified mode', () => {
    const verified = select({ verifiedFilter: 'verified' });
    expect(verified.tasks.map((item) => item.id)).toEqual(['t1', 't2', 's1']);

    const unverified = select({ verifiedFilter: 'unverified' });
    expect(unverified.tasks.map((item) => item.id)).toEqual(['t3', 't5', 't4', 's1']);

    const realData = select(
      { verifiedFilter: 'verified' },
      { tasks: seedTasks, snippets: [], packs: seedPacks },
    );
    expect(realData.tasks.length).toBeGreaterThan(0);
    expect(realData.tasks.every((item) => item.verified)).toBe(true);
  });

  it('6. scopes favorites (tasks + single commands) and mine (snippets)', () => {
    const favorites = select(
      { view: 'favorites' },
      { favorites: ['task:t1', 'cmd:t2:npm'] },
    );

    expect(favorites.tasks.map((item) => item.id)).toEqual(['t1', 'cmd:t2:npm']);
    expect(favorites.tasks[0]?.variants).toHaveLength(2);
    expect(favorites.tasks[1]?.variants).toHaveLength(1);

    const mine = select({ view: 'mine' });
    expect(mine.tasks.map((item) => item.id)).toEqual(['s1']);
  });

  it('7. ignores stale favorite ids silently', () => {
    const result = select(
      { view: 'favorites' },
      { favorites: ['task:missing', 'cmd:missing:npm', 'cmd:t1:deno'] },
    );

    expect(result.tasks).toHaveLength(0);
    expect(result.total).toBe(0);
  });

  it('8. restricts categories, results and manager chips to the active pack', () => {
    const js = select();
    expect(js.categoryCounts.node).toBe(0);
    expect(js.availableManagers.map((manager) => manager.id)).toEqual(['npm', 'bun', 'pnpm']);
    expect(js.tasks.map((item) => item.id)).not.toContain('t6');

    const node = select({ packId: 'node' });
    expect(node.tasks.map((item) => item.id)).toEqual(['t6', 't7', 's1']);
    expect(node.availableManagers.map((manager) => manager.id)).toEqual(['node', 'npm']);
    expect(node.categoryCounts.install).toBe(0);
  });

  it('9. searches across all packs by default', () => {
    const result = select({ query: 'fnm' });

    expect(result.tasks.map((item) => item.id)).toEqual(['t6']);
    expect(result.categoryCounts.node).toBe(1);
    expect(result.availableManagers.map((manager) => manager.id)).toContain('node');
  });

  it('10. sorts variants by speed for speed packs and keeps data order for listed packs', () => {
    const speed = select({ packId: 'js' }).tasks.find((item) => item.id === 't1');
    expect(speed?.variants.map((variant) => variant.manager)).toEqual(['bun', 'npm']);

    const listed = select({ packId: 'node' }).tasks.find((item) => item.id === 't6');
    expect(listed?.ordering).toBe('listed');
    expect(listed?.variants.map((variant) => variant.manager)).toEqual(['node', 'npm']);
  });
});

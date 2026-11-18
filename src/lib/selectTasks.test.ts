import { describe, expect, it } from 'vitest';
import { tasks as seedTasks } from '../data';
import type { Category, Manager, Task } from '../data/types';
import type { Snippet } from './snippets';
import {
  selectTasks,
  type Filters,
  type SelectorInput,
} from './selectTasks';

const managers: Manager[] = [
  { id: 'bun', name: 'Bun', kind: 'package-manager', runner: 'bunx', speedRank: 1, website: '' },
  { id: 'pnpm', name: 'pnpm', kind: 'package-manager', runner: 'pnpm dlx', speedRank: 2, website: '' },
  { id: 'yarn', name: 'Yarn (v2+)', kind: 'package-manager', runner: 'yarn dlx', speedRank: 3, website: '' },
  { id: 'npm', name: 'npm', kind: 'package-manager', runner: 'npx', speedRank: 4, website: '' },
];

const categories: Category[] = [
  { id: 'install', name: 'Install', description: '', icon: 'download', order: 1 },
  { id: 'cache', name: 'Cache', description: '', icon: 'trash', order: 2 },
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
    variants: variants.map(([manager, command]) => ({ manager, command })),
  };
}

const fixtureTasks: Task[] = [
  task('t1', 'install', true, [['bun', 'bun install'], ['npm', 'npm install']], 'Install project dependencies'),
  task('t2', 'cache', true, [['npm', 'npm cache clean'], ['pnpm', 'pnpm store prune']], 'Clear the cache'),
  task('t3', 'install', false, [['pnpm', 'pnpm install --frozen-lockfile']], 'Install from lockfile'),
  task('t4', 'cache', false, [['bun', 'bun pm cache rm']], 'Remove cached packages'),
  task('t5', 'install', false, [['npm', 'npm ci'], ['pnpm', 'pnpm ci'], ['bun', 'bun ci']], 'Continuous integration install'),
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
  verifiedOnly: false,
};

function select(
  filters: Partial<Filters> = {},
  overrides: Partial<SelectorInput> = {},
) {
  return selectTasks({
    filters: { ...baseFilters, ...filters },
    managers,
    categories,
    tasks: fixtureTasks,
    snippets: [snippet],
    favorites: [],
    ...overrides,
  });
}

describe('selectTasks', () => {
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

  it('4. composes query, category, managers and verifiedOnly', () => {
    const result = select({
      query: 'cache',
      category: 'cache',
      managers: ['npm'],
      verifiedOnly: true,
    });

    expect(result.tasks.map((item) => item.id)).toEqual(['t2']);
    expect(result.tasks[0]?.variants.map((variant) => variant.manager)).toEqual(['npm']);
  });

  it('5. keeps snippets in verifiedOnly and finds zero verified seed tasks', () => {
    const result = select({ verifiedOnly: true });

    expect(result.tasks.map((item) => item.id)).toEqual(['t1', 't2', 's1']);
    expect(result.tasks.some((item) => item.task && !item.task.verified)).toBe(false);

    const realData = select({ verifiedOnly: true }, { tasks: seedTasks, snippets: [] });
    expect(realData.tasks).toHaveLength(0);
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
});

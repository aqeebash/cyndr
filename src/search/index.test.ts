// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { categories, tasks } from '../data';
import { MY_COMMANDS_CATEGORY_ID, type Snippet } from '../lib/snippets';
import { buildIndex, search, searchAll, toSearchDocument } from './index';

const command = tasks[0]?.variants[0]?.command ?? '';
if (!command) throw new Error('Missing bundled command fixture');

const snippet: Snippet = {
  id: 'snippet-1',
  title: 'My local task',
  command,
  note: 'A local note',
  tags: ['local'],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const topIds = (query: string): string[] =>
  search(query)
    .slice(0, 3)
    .map((task) => task.id);

describe('search', () => {
  it.each([
    ['frozen lockfile', 'install-frozen'],
    ['ci install', 'install-frozen'],
    ['clear cache', 'cache-clear'],
    ['bunx', 'exec-run-once'],
    ['remove dependency', 'remove-dependency'],
  ])('ranks "%s" with %s in the top 3', (query, expectedId) => {
    expect(topIds(query)).toContain(expectedId);
  });

  it('returns a workspaces task in the top 3 for "workspace"', () => {
    const top = search('workspace').slice(0, 3);

    expect(top.some((task) => task.category === 'workspaces')).toBe(true);
  });

  it('returns every task in category order for an empty query', () => {
    const results = search('');
    const orders = results.map(
      (task) => categories.find((category) => category.id === task.category)?.order ?? Infinity,
    );

    expect(results).toHaveLength(tasks.length);
    expect(orders).toEqual([...orders].sort((left, right) => left - right));
  });

  it('filters by category', () => {
    const results = search('', { category: 'workspaces' });

    expect(results.length).toBeGreaterThan(0);
    expect(results.every((task) => task.category === 'workspaces')).toBe(true);
  });

  it('filters by manager', () => {
    const results = search('', { managers: ['deno'] });

    expect(results.length).toBeGreaterThan(0);
    expect(
      results.every((task) => task.variants.some((variant) => variant.manager === 'deno')),
    ).toBe(true);
  });

  it('treats an empty manager filter as no filter', () => {
    expect(search('', { managers: [] })).toHaveLength(tasks.length);
  });

  it('indexes title, tags, aliases and command text', () => {
    const task = tasks.find((candidate) => candidate.id === 'install-frozen');
    expect(task).toBeDefined();
    if (!task) return;

    const document = toSearchDocument(task);
    expect(document.tags).toContain('lockfile');
    expect(document.aliases).toContain('ci install');
    expect(document.commands).toContain('npm ci');

    const index = buildIndex([task]);
    expect(index.search('frozen').map((result) => result.id)).toContain('install-frozen');
  });
});

describe('searchAll', () => {
  it('includes user snippets in search results', () => {
    const results = searchAll('local task', { snippets: [snippet] });

    expect(results).toContainEqual({ kind: 'snippet', snippet });
  });

  it('lists snippets in the My commands category for an empty query', () => {
    const results = searchAll('', {
      snippets: [snippet],
      category: MY_COMMANDS_CATEGORY_ID,
    });

    expect(results).toEqual([{ kind: 'snippet', snippet }]);
  });

  it('excludes snippets when a manager filter is active', () => {
    const results = searchAll('local task', {
      snippets: [snippet],
      managers: ['npm'],
    });

    expect(results.some((result) => result.kind === 'snippet')).toBe(false);
  });
});

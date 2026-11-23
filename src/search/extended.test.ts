// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { flags, tasks } from '../data';
import type { Flag, Task } from '../data/types';
import { taskFavoriteKey } from '../lib/favorites';
import { search, searchFlags, searchNamed } from './index';

const minimalTask = (id: string, title: string, aliases: string[] = []): Task => ({
  id,
  category: 'browse',
  title,
  description: `${title} description`,
  tags: [],
  aliases,
  verified: true,
  verifiedOn: '2026-11-23',
  variants: [{ manager: 'npm', command: `${id} --example` }],
});

describe('extended search', () => {
  it('ranks an exact task match above a merely frequent one', () => {
    const popular = minimalTask('popular', 'Popular task', ['exact phrase']);
    const exact = minimalTask('exact', 'exact phrase');
    const results = search('exact phrase', {
      tasks: [popular, exact],
      categories: [],
      signals: { usage: { popular: 10_000 } },
    });

    expect(results[0]?.id).toBe('exact');
  });

  it('uses favorites as a small tie-breaker', () => {
    const first = minimalTask('first', 'Git branch');
    const second = minimalTask('second', 'Git branch');
    const results = search('git branch', {
      tasks: [first, second],
      categories: [],
      signals: { favorites: [taskFavoriteKey('second')] },
    });

    expect(results[0]?.id).toBe('second');
  });

  it('searches flags independently and filters by pack and command', () => {
    expect(searchFlags('detached').some((flag) => flag.id === 'docker-run-detach')).toBe(true);
    expect(searchFlags('detach', { pack: 'kubernetes' })).toEqual([]);
    expect(searchFlags('tag', { command: 'docker-image-build' }).every((flag) =>
      flag.commands.includes('docker-image-build'),
    )).toBe(true);
  });

  it('indexes flag descriptions and long forms', () => {
    const flag: Flag = {
      id: 'test-verbose',
      pack: 'git',
      commands: ['git-clone'],
      long: '--verbose',
      description: 'Print verbose progress output',
      argumentType: 'none',
      takesValue: false,
      optional: true,
    };
    expect(searchFlags('progress', { flags: [flag] })).toEqual([flag]);
    expect(searchFlags('--verbose', { flags: [flag] })).toEqual([flag]);
  });

  it('searches user templates, collections and workflows by title and tags', () => {
    const items = [
      { id: 'a', title: 'Docker deploy', description: 'Push an image', tags: ['docker'] },
      { id: 'b', title: 'Git sync', description: 'Pull and push', tags: ['git'] },
    ];
    expect(searchNamed(items, 'deploy').map((item) => item.id)).toEqual(['a']);
    expect(searchNamed(items, 'git').map((item) => item.id)).toEqual(['b']);
    expect(searchNamed(items, '')).toHaveLength(2);
  });

  it('indexes command flags from task data', () => {
    const withFlag = tasks.find((task) =>
      task.variants.some((variant) => (variant.options ?? []).length > 0),
    );
    expect(withFlag).toBeDefined();
    if (!withFlag) return;
    const option = withFlag.variants.flatMap((variant) => variant.options ?? [])[0];
    if (!option?.token) return;
    expect(search(option.token, { tasks: [withFlag], categories: [] })).toContainEqual(withFlag);
  });

  it('exposes the bundled flag database', () => {
    expect(flags.length).toBeGreaterThan(0);
    expect(flags.every((flag) => flag.id && flag.description)).toBe(true);
  });
});

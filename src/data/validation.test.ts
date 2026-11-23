// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { Category, Manager, Pack, Task } from './types';
import {
  findDuplicateTaskIds,
  findEmptyCommands,
  findUnknownTaskCategories,
  findUnknownVariantManagers,
  validateDataset,
} from './validation';

const manager: Manager = {
  id: 'pnpm',
  name: 'pnpm',
  kind: 'package-manager',
  runner: null,
  speedRank: 2,
  website: 'https://pnpm.io',
  packs: ['js'],
};

const category: Category = {
  id: 'install',
  name: 'Install',
  description: 'Install dependencies',
  icon: 'download',
  order: 1,
  pack: 'js',
};

const packs: Pack[] = [
  { id: 'js', name: 'JavaScript', description: '', ordering: 'speed', default: true },
];

function makeTask(id: string, overrides: Partial<Task> = {}): Task {
  return {
    id,
    category: category.id,
    title: 'A valid task title',
    description: 'A valid task description.',
    tags: [],
    aliases: [],
    verified: false,
    variants: [{ manager: manager.id, command: 'fixture command' }],
    ...overrides,
  };
}

describe('cross-file data validation', () => {
  it('accepts a consistent dataset', () => {
    expect(validateDataset([manager], [category], [makeTask('one')], packs)).toEqual([]);
  });

  it('rejects duplicate task ids', () => {
    const errors = findDuplicateTaskIds([makeTask('one'), makeTask('one')]);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('one');
    expect(errors[0]).toMatch(/duplicate/i);
  });

  it('rejects a task category that is not in categories.json', () => {
    const errors = findUnknownTaskCategories(
      [makeTask('one', { category: 'missing' })],
      [category],
    );

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('one');
    expect(errors[0]).toContain('missing');
  });

  it('rejects a variant manager that is not in managers.json', () => {
    const errors = findUnknownVariantManagers(
      [makeTask('one', { variants: [{ manager: 'missing', command: 'fixture command' }] })],
      [manager],
    );

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('one');
    expect(errors[0]).toContain('missing');
  });

  it('rejects a whitespace-only command', () => {
    const errors = findEmptyCommands([
      makeTask('one', { variants: [{ manager: manager.id, command: '   ' }] }),
    ]);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('one');
    expect(errors[0]).toMatch(/empty command/i);
  });

  it('reports every broken rule at once', () => {
    const broken = makeTask('one', {
      category: 'missing',
      variants: [{ manager: 'missing', command: '   ' }],
    });

    expect(validateDataset([manager], [category], [broken, makeTask('one')], packs)).toHaveLength(4);
  });
});

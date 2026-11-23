// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  categorySchema,
  managerSchema,
  parseData,
  taskSchema,
  tasksSchema,
  variantSchema,
} from './schema';
import type { Category, Manager, Task, Variant } from './types';

const manager: Manager = {
  id: 'pnpm',
  name: 'pnpm',
  kind: 'package-manager',
  runner: 'pnpm dlx',
  speedRank: 2,
  website: 'https://pnpm.io',
  packs: ['js'],
};

const category: Category = {
  id: 'install',
  name: 'Install & Setup',
  description: 'Install dependencies',
  icon: 'download',
  order: 1,
  pack: 'js',
};

const variant: Variant = { manager: 'pnpm', command: 'fixture command' };

const task: Task = {
  id: 'install-all',
  category: 'install',
  title: 'Install all dependencies',
  description: 'Install everything from the manifest.',
  tags: ['install'],
  aliases: ['install packages'],
  verified: false,
  variants: [variant],
};

describe('data schemas', () => {
  it('accepts the documented shapes', () => {
    expect(managerSchema.parse(manager)).toEqual(manager);
    expect(categorySchema.parse(category)).toEqual(category);
    expect(variantSchema.parse(variant)).toEqual(variant);
    expect(taskSchema.parse(task)).toEqual(task);
  });

  it('rejects unknown properties in tasks', () => {
    expect(() => taskSchema.parse({ ...task, unexpected: true })).toThrow();
  });

  it('rejects a task with no variants', () => {
    expect(() => taskSchema.parse({ ...task, variants: [] })).toThrow();
  });

  it('rejects a non-kebab-case task id', () => {
    expect(() => taskSchema.parse({ ...task, id: 'Install All' })).toThrow();
  });

  it('includes the source label in parse errors', () => {
    expect(() => parseData({}, tasksSchema, 'data/tasks/broken.json')).toThrow(
      /data\/tasks\/broken\.json/,
    );
  });
});

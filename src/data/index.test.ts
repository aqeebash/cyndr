// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { categories, getManager, getPack, getTasksByCategory, managers, packs, tasks } from './index';
import { validateDataset } from './validation';

describe('bundled data loader', () => {
  it('loads validated data from all JSON files', () => {
    expect(packs.length).toBeGreaterThan(0);
    expect(managers.length).toBeGreaterThan(0);
    expect(categories.length).toBeGreaterThan(0);
    expect(tasks.length).toBeGreaterThan(0);
    expect(validateDataset(managers, categories, tasks, packs)).toEqual([]);
  });

  it('looks up packs by id', () => {
    expect(getPack('js')?.default).toBe(true);
    expect(getPack('missing')).toBeUndefined();
  });

  it('looks up managers by id', () => {
    expect(getManager('pnpm')?.name).toBe('pnpm');
    expect(getManager('missing')).toBeUndefined();
  });

  it('looks up tasks by category', () => {
    const installTasks = getTasksByCategory('install');

    expect(installTasks.length).toBeGreaterThan(0);
    expect(installTasks.every((task) => task.category === 'install')).toBe(true);
    expect(getTasksByCategory('missing')).toEqual([]);
  });
});

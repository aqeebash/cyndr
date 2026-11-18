import { describe, expect, it } from 'vitest';
import { categories, getManager, getTasksByCategory, managers, tasks } from './index';
import { validateDataset } from './validation';

describe('bundled data loader', () => {
  it('loads validated data from all JSON files', () => {
    expect(managers.length).toBeGreaterThan(0);
    expect(categories.length).toBeGreaterThan(0);
    expect(tasks.length).toBeGreaterThan(0);
    expect(validateDataset(managers, categories, tasks)).toEqual([]);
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

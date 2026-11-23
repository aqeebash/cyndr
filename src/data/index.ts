import managersJson from '../../data/managers.json';
import categoriesJson from '../../data/categories.json';
import packsJson from '../../data/packs.json';
import {
  categoriesSchema,
  flagsSchema,
  managersSchema,
  packsSchema,
  parseData,
  tasksSchema,
} from './schema';
import type { Category, Flag, Manager, Pack, Task } from './types';

const taskFiles = import.meta.glob<unknown>('../../data/tasks/*.json', {
  eager: true,
  import: 'default',
});
const flagFiles = import.meta.glob<unknown>('../../data/flags/*.json', {
  eager: true,
  import: 'default',
});

export const packs: Pack[] = parseData(packsJson, packsSchema, 'data/packs.json');
export const managers: Manager[] = parseData(managersJson, managersSchema, 'data/managers.json');
export const categories: Category[] = parseData(
  categoriesJson,
  categoriesSchema,
  'data/categories.json',
);
export const tasks: Task[] = Object.entries(taskFiles)
  .sort(([left], [right]) => left.localeCompare(right))
  .flatMap(([path, raw]) => parseData(raw, tasksSchema, path));
export const flags: Flag[] = Object.entries(flagFiles)
  .sort(([left], [right]) => left.localeCompare(right))
  .flatMap(([path, raw]) => parseData(raw, flagsSchema, path));

export function getPack(id: string): Pack | undefined {
  return packs.find((pack) => pack.id === id);
}

export function getManager(id: string): Manager | undefined {
  return managers.find((manager) => manager.id === id);
}

export function getTasksByCategory(id: string): Task[] {
  return tasks.filter((task) => task.category === id);
}

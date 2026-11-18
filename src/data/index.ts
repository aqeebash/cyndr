import managersJson from '../../data/managers.json';
import categoriesJson from '../../data/categories.json';
import { categoriesSchema, managersSchema, parseData, tasksSchema } from './schema';
import type { Category, Manager, Task } from './types';

const taskFiles = import.meta.glob<unknown>('../../data/tasks/*.json', {
  eager: true,
  import: 'default',
});

export const managers: Manager[] = parseData(managersJson, managersSchema, 'data/managers.json');
export const categories: Category[] = parseData(
  categoriesJson,
  categoriesSchema,
  'data/categories.json',
);
export const tasks: Task[] = Object.entries(taskFiles)
  .sort(([left], [right]) => left.localeCompare(right))
  .flatMap(([path, raw]) => parseData(raw, tasksSchema, path));

export function getManager(id: string): Manager | undefined {
  return managers.find((manager) => manager.id === id);
}

export function getTasksByCategory(id: string): Task[] {
  return tasks.filter((task) => task.category === id);
}

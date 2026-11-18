import type { Category, Manager, Task } from './types';

/** Cross-file rules that Zod cannot check from a single JSON file. Each returns readable errors. */
export function findDuplicateTaskIds(tasks: Task[]): string[] {
  const counts = new Map<string, number>();

  for (const task of tasks) {
    counts.set(task.id, (counts.get(task.id) ?? 0) + 1);
  }

  return [...counts.entries()]
    .filter(([, count]) => count > 1)
    .map(([id, count]) => `Duplicate task id "${id}" (${count} occurrences)`);
}

export function findUnknownTaskCategories(tasks: Task[], categories: Category[]): string[] {
  const categoryIds = new Set(categories.map((category) => category.id));

  return tasks
    .filter((task) => !categoryIds.has(task.category))
    .map((task) => `Task "${task.id}" references unknown category "${task.category}"`);
}

export function findUnknownVariantManagers(tasks: Task[], managers: Manager[]): string[] {
  const managerIds = new Set(managers.map((manager) => manager.id));

  return tasks.flatMap((task) =>
    task.variants
      .filter((variant) => !managerIds.has(variant.manager))
      .map(
        (variant) => `Task "${task.id}" variant references unknown manager "${variant.manager}"`,
      ),
  );
}

export function findEmptyCommands(tasks: Task[]): string[] {
  return tasks.flatMap((task) =>
    task.variants
      .filter((variant) => variant.command.trim().length === 0)
      .map((variant) => `Task "${task.id}" (${variant.manager}) has an empty command`),
  );
}

export function validateDataset(
  managers: Manager[],
  categories: Category[],
  tasks: Task[],
): string[] {
  return [
    ...findDuplicateTaskIds(tasks),
    ...findUnknownTaskCategories(tasks, categories),
    ...findUnknownVariantManagers(tasks, managers),
    ...findEmptyCommands(tasks),
  ];
}

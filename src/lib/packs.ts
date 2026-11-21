import type { Category, Manager, Pack, PackOrdering, Task } from '../data/types';

/** The pack marked `default` in packs.json, falling back to the first one. */
export function defaultPackId(packs: Pack[]): string {
  return packs.find((pack) => pack.default)?.id ?? packs[0]?.id ?? '';
}

/** Resolves a stored pack id to one that exists, falling back to the default pack. */
export function resolvePackId(packs: Pack[], packId: string): string {
  return packs.find((pack) => pack.id === packId)?.id ?? defaultPackId(packs);
}

export function categoriesInPack(categories: Category[], packId: string): Category[] {
  if (!packId) return categories;
  return categories.filter((category) => category.pack === packId);
}

export function tasksInPack(tasks: Task[], categories: Category[], packId: string): Task[] {
  if (!packId) return tasks;
  const categoryIds = new Set(
    categories.filter((category) => category.pack === packId).map((category) => category.id),
  );
  return tasks.filter((task) => categoryIds.has(task.category));
}

export function packIdForTask(task: Task, categories: Category[]): string {
  return categories.find((category) => category.id === task.category)?.pack ?? '';
}

export function orderingForTask(
  task: Task,
  categories: Category[],
  packs: Pack[],
): PackOrdering {
  const packId = packIdForTask(task, categories);
  return packs.find((pack) => pack.id === packId)?.ordering ?? 'speed';
}

/** Manager ids in first-appearance order across the variants of the given tasks. */
export function managerIdsInTasks(tasks: Task[]): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();

  for (const task of tasks) {
    for (const variant of task.variants) {
      if (seen.has(variant.manager)) continue;
      seen.add(variant.manager);
      ids.push(variant.manager);
    }
  }

  return ids;
}

/** Chips are derived from visible tasks, never from every entry in managers.json. */
export function managersInTasks(tasks: Task[], allManagers: Manager[]): Manager[] {
  return managerIdsInTasks(tasks).flatMap((id) => {
    const manager = allManagers.find((candidate) => candidate.id === id);
    return manager ? [manager] : [];
  });
}

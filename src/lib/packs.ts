import type { Category, Flag, Manager, Pack, PackOrdering, Task } from '../data/types';

/** Sentinel for searching and browsing every bundled pack at once. */
export const ALL_PACKS_ID = 'all';

/** The pack marked `default` in packs.json, falling back to the first one. */
export function defaultPackId(packs: Pack[]): string {
  return packs.find((pack) => pack.default)?.id ?? packs[0]?.id ?? '';
}

/** Resolves a stored pack id to one that exists, falling back to the default pack. */
export function resolvePackId(packs: Pack[], packId: string): string {
  if (packId === ALL_PACKS_ID) return ALL_PACKS_ID;
  return packs.find((pack) => pack.id === packId)?.id ?? defaultPackId(packs);
}

export function categoriesInPack(categories: Category[], packId: string): Category[] {
  if (!packId || packId === ALL_PACKS_ID) return categories;
  return categories.filter((category) => category.pack === packId);
}

export function tasksInPack(tasks: Task[], categories: Category[], packId: string): Task[] {
  if (!packId || packId === ALL_PACKS_ID) return tasks;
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

export interface PackStats {
  commandCount: number;
  variantCount: number;
  managerCount: number;
  categoryCount: number;
  verifiedCount: number;
  flagCount: number;
}

/** Aggregate pack metadata from bundled data. Kept out of components so views stay presentational. */
export function statsForPacks(
  packs: Pack[],
  tasks: Task[],
  categories: Category[],
  flags: Flag[] = [],
): Record<string, PackStats> {
  const stats: Record<string, PackStats> = Object.fromEntries(
    packs.map((pack) => [
      pack.id,
      {
        commandCount: 0,
        variantCount: 0,
        managerCount: 0,
        categoryCount: 0,
        verifiedCount: 0,
        flagCount: 0,
      },
    ]),
  );
  const packIdByCategory = new Map(categories.map((category) => [category.id, category.pack]));
  const managersByPack = new Map<string, Set<string>>();

  for (const task of tasks) {
    const packId = packIdByCategory.get(task.category);
    if (!packId) continue;
    const entry = stats[packId];
    if (!entry) continue;

    entry.commandCount += 1;
    entry.variantCount += task.variants.length;
    if (task.verified) entry.verifiedCount += 1;
    const managerSet = managersByPack.get(packId) ?? new Set<string>();
    for (const variant of task.variants) managerSet.add(variant.manager);
    managersByPack.set(packId, managerSet);
  }

  for (const category of categories) {
    const entry = stats[category.pack];
    if (entry) entry.categoryCount += 1;
  }
  for (const flag of flags) {
    const entry = stats[flag.pack];
    if (entry) entry.flagCount += 1;
  }
  for (const pack of packs) {
    stats[pack.id].managerCount = managersByPack.get(pack.id)?.size ?? 0;
  }

  return stats;
}

/** Chips are derived from visible tasks, never from every entry in managers.json. */
export function managersInTasks(tasks: Task[], allManagers: Manager[]): Manager[] {
  return managerIdsInTasks(tasks).flatMap((id) => {
    const manager = allManagers.find((candidate) => candidate.id === id);
    return manager ? [manager] : [];
  });
}

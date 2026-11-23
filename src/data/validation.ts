import type { Category, Flag, Manager, Pack, Task } from './types';

function duplicateIds(values: Array<{ id: string }>, label: string): string[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value.id, (counts.get(value.id) ?? 0) + 1);
  return [...counts.entries()]
    .filter(([, count]) => count > 1)
    .map(([id, count]) => `Duplicate ${label} id "${id}" (${count} occurrences)`);
}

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

export function findInvalidVerifiedDates(tasks: Task[]): string[] {
  const isoDate = /^\d{4}-\d{2}-\d{2}$/;

  return tasks.flatMap((task) => {
    const errors: string[] = [];
    if (task.verified && !task.verifiedOn) {
      errors.push(`Task "${task.id}" is verified but has no verifiedOn date`);
    }
    if (task.verifiedOn && !isoDate.test(task.verifiedOn)) {
      errors.push(`Task "${task.id}" has an invalid verifiedOn date "${task.verifiedOn}"`);
    }
    if (!task.verified && task.verifiedOn) {
      errors.push(`Task "${task.id}" is unverified but has a verifiedOn date`);
    }
    return errors;
  });
}

export function findInvalidPackReferences(
  categories: Category[],
  managers: Manager[],
  packs: Pack[],
): string[] {
  const packIds = new Set(packs.map((pack) => pack.id));
  const errors: string[] = [];

  if (packIds.size !== packs.length) errors.push('Duplicate pack id in data/packs.json');
  if (packs.filter((pack) => pack.default).length > 1) {
    errors.push('More than one pack is marked as default');
  }

  for (const category of categories) {
    if (!packIds.has(category.pack)) {
      errors.push(`Category "${category.id}" references unknown pack "${category.pack}"`);
    }
  }

  for (const manager of managers) {
    for (const packId of manager.packs) {
      if (!packIds.has(packId)) {
        errors.push(`Manager "${manager.id}" references unknown pack "${packId}"`);
      }
    }
  }

  return errors;
}

export function findDuplicateVariantIds(tasks: Task[]): string[] {
  const variants = tasks.flatMap((task) =>
    task.variants.flatMap((variant) => (variant.id ? [{ id: variant.id }] : [])),
  );
  return duplicateIds(variants, 'variant');
}

export function findInvalidFlagReferences(
  flags: Flag[],
  tasks: Task[],
  packs: Pack[],
): string[] {
  const packIds = new Set(packs.map((pack) => pack.id));
  const commandIds = new Set(tasks.flatMap((task) => [task.id, ...(task.variants.flatMap((v) => (v.id ? [v.id] : [])))]));
  const flagIds = new Set(flags.map((flag) => flag.id));
  const errors: string[] = [];

  for (const flag of flags) {
    if (!packIds.has(flag.pack)) {
      errors.push(`Flag "${flag.id}" references unknown pack "${flag.pack}"`);
    }
    for (const command of flag.commands) {
      if (!commandIds.has(command)) {
        errors.push(`Flag "${flag.id}" references unknown command "${command}"`);
      }
    }
    for (const related of [...(flag.conflicts ?? []), ...(flag.requires ?? []), ...(flag.related ?? [])]) {
      if (!flagIds.has(related)) {
        errors.push(`Flag "${flag.id}" references unknown flag "${related}"`);
      }
    }
    if (flag.takesValue && flag.argumentType === 'none') {
      errors.push(`Flag "${flag.id}" takes a value but has argumentType "none"`);
    }
  }

  return errors;
}

export function findInvalidVerificationMetadata(tasks: Task[], flags: Flag[]): string[] {
  const errors: string[] = [];
  const check = (label: string, verification?: Task['verification']): void => {
    if (!verification) return;
    if (verification.status === 'verified-execution') {
      if (!verification.verifiedOn || !verification.testedVersion) {
        errors.push(`${label} claims execution verification without a date and tested version`);
      }
      if (verification.method && verification.method !== 'execution') {
        errors.push(`${label} claims execution verification with a different method`);
      }
    }
    if (verification.status === 'verified-docs' && !verification.source) {
      errors.push(`${label} claims documentation verification without a source`);
    }
    if (verification.status === 'unverified' && verification.verifiedOn) {
      errors.push(`${label} is unverified but has a verification date`);
    }
  };

  for (const task of tasks) {
    check(`Task "${task.id}"`, task.verification);
    for (const variant of task.variants) {
      check(`Variant "${variant.id ?? task.id}"`, variant.verification);
    }
  }
  for (const flag of flags) check(`Flag "${flag.id}"`, flag.verification);

  return errors;
}

export function validateDataset(
  managers: Manager[],
  categories: Category[],
  tasks: Task[],
  packs: Pack[] = [],
  flags: Flag[] = [],
): string[] {
  return [
    ...findDuplicateTaskIds(tasks),
    ...findDuplicateVariantIds(tasks),
    ...findUnknownTaskCategories(tasks, categories),
    ...findUnknownVariantManagers(tasks, managers),
    ...findEmptyCommands(tasks),
    ...findInvalidVerifiedDates(tasks),
    ...findInvalidPackReferences(categories, managers, packs),
    ...findInvalidFlagReferences(flags, tasks, packs),
    ...findInvalidVerificationMetadata(tasks, flags),
  ];
}

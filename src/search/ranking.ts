import type { Manager, PackOrdering, Variant } from '../data/types';

/**
 * Stable speed sort: preferred managers first (in the given order), then typical speed.
 * Packs with `listed` ordering keep the exact order from the data file.
 */
export function sortVariants(
  variants: Variant[],
  managers: Manager[],
  preferredManagers: string[] = [],
  ordering: PackOrdering = 'speed',
): Variant[] {
  if (ordering === 'listed') return [...variants];

  const speedByManager = new Map(managers.map((manager) => [manager.id, manager.speedRank]));
  const preferredByManager = new Map(preferredManagers.map((id, index) => [id, index]));
  const fallbackRank = Number.MAX_SAFE_INTEGER;

  return variants
    .map((variant, originalIndex) => ({ variant, originalIndex }))
    .sort((left, right) => {
      const leftPreferred = preferredByManager.get(left.variant.manager);
      const rightPreferred = preferredByManager.get(right.variant.manager);

      if (leftPreferred !== undefined && rightPreferred !== undefined) {
        if (leftPreferred !== rightPreferred) return leftPreferred - rightPreferred;
      } else if (leftPreferred !== undefined) {
        return -1;
      } else if (rightPreferred !== undefined) {
        return 1;
      }

      const leftRank =
        left.variant.speedRank ?? speedByManager.get(left.variant.manager) ?? fallbackRank;
      const rightRank =
        right.variant.speedRank ?? speedByManager.get(right.variant.manager) ?? fallbackRank;

      return leftRank - rightRank || left.originalIndex - right.originalIndex;
    })
    .map(({ variant }) => variant);
}

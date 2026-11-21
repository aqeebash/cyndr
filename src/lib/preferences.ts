import { z } from 'zod';

export type ResultView = 'cards' | 'list';
export type VerifiedFilter = 'all' | 'verified' | 'unverified';

export const STORAGE_KEY = 'cyndr:preferences:v1';

export const preferencesSchema = z.object({
  view: z.enum(['cards', 'list']).default('cards'),
  verifiedFilter: z.enum(['all', 'verified', 'unverified']).default('all'),
  packId: z.string().min(1).default('js'),
  searchAllPacks: z.boolean().default(false),
  preferredManagers: z.array(z.string()).default([]),
});
export type Preferences = z.infer<typeof preferencesSchema>;

export const DEFAULT_PREFERENCES: Preferences = {
  view: 'cards',
  verifiedFilter: 'all',
  packId: 'js',
  searchAllPacks: false,
  preferredManagers: [],
};

/** Requires the current shape; unknown keys such as old `verifiedOnly` are ignored. */
export function isPreferences(value: unknown): value is Preferences {
  if (!preferencesSchema.safeParse(value).success) return false;
  if (typeof value !== 'object' || value === null) return false;
  return ['view', 'verifiedFilter', 'packId', 'searchAllPacks', 'preferredManagers'].every((key) =>
    key in value,
  );
}

/** Reads old or partial stored preferences and normalizes them to the new shape. */
export function readNormalizedPreferences(): Preferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;

    const parsed: unknown = JSON.parse(raw);
    const result = preferencesSchema.safeParse(parsed);
    if (!result.success) return DEFAULT_PREFERENCES;

    const legacy = parsed && typeof parsed === 'object' ? (parsed as { verifiedOnly?: unknown }) : {};
    return {
      ...result.data,
      verifiedFilter:
        result.data.verifiedFilter === 'all' && legacy.verifiedOnly === true
          ? 'verified'
          : result.data.verifiedFilter,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

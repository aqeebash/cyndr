import { z } from 'zod';

export type ResultView = 'cards' | 'list';

export const STORAGE_KEY = 'cyndr:preferences:v1';

export const preferencesSchema = z.object({
  view: z.enum(['cards', 'list']).default('cards'),
  verifiedOnly: z.boolean().default(false),
  preferredManagers: z.array(z.string()).default([]),
});
export type Preferences = z.infer<typeof preferencesSchema>;

export const DEFAULT_PREFERENCES: Preferences = {
  view: 'cards',
  verifiedOnly: false,
  preferredManagers: [],
};

/** Requires the new shape; unknown keys such as old `theme` are ignored by the schema. */
export function isPreferences(value: unknown): value is Preferences {
  if (!preferencesSchema.safeParse(value).success) return false;
  if (typeof value !== 'object' || value === null) return false;
  return ['view', 'verifiedOnly', 'preferredManagers'].every((key) => key in value);
}

/** Reads old or partial stored preferences and normalizes them to the new shape. */
export function readNormalizedPreferences(): Preferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;

    const parsed: unknown = JSON.parse(raw);
    const result = preferencesSchema.safeParse(parsed);
    return result.success ? result.data : DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

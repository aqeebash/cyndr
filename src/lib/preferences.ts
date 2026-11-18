import { z } from 'zod';

export const STORAGE_KEY = 'cyndr:preferences:v1';

export const themeSchema = z.enum(['system', 'light', 'dark']);
export type Theme = z.infer<typeof themeSchema>;

export const preferencesSchema = z
  .object({
    favoriteTasks: z.array(z.string()),
    favoriteCommands: z.array(z.string()),
    preferredManagers: z.array(z.string()),
    theme: themeSchema,
    hideUnverified: z.boolean(),
  })
  .strict();
export type Preferences = z.infer<typeof preferencesSchema>;

export const DEFAULT_PREFERENCES: Preferences = {
  favoriteTasks: [],
  favoriteCommands: [],
  preferredManagers: [],
  theme: 'system',
  hideUnverified: false,
};

export function isPreferences(value: unknown): value is Preferences {
  return preferencesSchema.safeParse(value).success;
}

export function commandFavoriteKey(taskId: string, managerId: string): string {
  return `${taskId}:${managerId}`;
}

export function parseCommandFavoriteKey(key: string): { taskId: string; managerId: string } | null {
  const separator = key.indexOf(':');
  if (separator <= 0 || separator === key.length - 1) return null;

  return { taskId: key.slice(0, separator), managerId: key.slice(separator + 1) };
}

export function toggleInList(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

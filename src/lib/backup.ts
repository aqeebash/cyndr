import { z } from 'zod';
import { preferencesSchema, type Preferences } from './preferences';
import { snippetSchema, type Snippet } from './snippets';

export const BACKUP_VERSION = 1;

export const backupSchema = z
  .object({
    version: z.literal(BACKUP_VERSION),
    preferences: preferencesSchema,
    snippets: z.array(snippetSchema),
  })
  .strict();
export type BackupData = z.infer<typeof backupSchema>;

export interface UserData {
  preferences: Preferences;
  snippets: Snippet[];
}

export function createBackup(preferences: Preferences, snippets: Snippet[]): BackupData {
  return {
    version: BACKUP_VERSION,
    preferences,
    snippets,
  };
}

export function serializeBackup(backup: BackupData): string {
  return `${JSON.stringify(backup, null, 2)}\n`;
}

export function parseBackup(text: string): BackupData {
  let value: unknown;

  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('Invalid backup file: the file is not valid JSON.');
  }

  const result = backupSchema.safeParse(value);

  if (!result.success) {
    if (result.error.issues.some((issue) => issue.path[0] === 'version')) {
      throw new Error(`Unsupported backup version. Expected version ${BACKUP_VERSION}.`);
    }

    const details = result.error.issues
      .map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid backup file: ${details}`);
  }

  return result.data;
}

function uniqueStrings(values: string[]): string[] {
  return [...new Set(values)];
}

/**
 * Merge is additive: current settings and conflicting snippets are kept, while
 * missing favorites, pins and snippets are added.
 */
export function mergeUserData(current: UserData, incoming: UserData): UserData {
  const snippets = [...current.snippets];
  const knownIds = new Set(snippets.map((snippet) => snippet.id));

  for (const snippet of incoming.snippets) {
    if (knownIds.has(snippet.id)) continue;
    snippets.push(snippet);
    knownIds.add(snippet.id);
  }

  return {
    preferences: {
      ...current.preferences,
      favoriteTasks: uniqueStrings([
        ...current.preferences.favoriteTasks,
        ...incoming.preferences.favoriteTasks,
      ]),
      favoriteCommands: uniqueStrings([
        ...current.preferences.favoriteCommands,
        ...incoming.preferences.favoriteCommands,
      ]),
      preferredManagers: uniqueStrings([
        ...current.preferences.preferredManagers,
        ...incoming.preferences.preferredManagers,
      ]),
    },
    snippets,
  };
}

export function mergeBackup(current: UserData, backup: BackupData): UserData {
  return mergeUserData(current, {
    preferences: backup.preferences,
    snippets: backup.snippets,
  });
}

export function backupToUserData(backup: BackupData): UserData {
  return {
    preferences: backup.preferences,
    snippets: backup.snippets,
  };
}

export function downloadBackup(backup: BackupData): void {
  const blob = new Blob([serializeBackup(backup)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `cyndr-backup-v${backup.version}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

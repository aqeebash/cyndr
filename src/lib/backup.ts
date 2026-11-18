import { z } from 'zod';
import { favoriteKeySchema } from './favorites';
import { preferencesSchema, type Preferences } from './preferences';
import { snippetSchema, type Snippet } from './snippets';

export const BACKUP_VERSION = 2;

export const backupSchema = z
  .object({
    version: z.literal(BACKUP_VERSION),
    preferences: preferencesSchema,
    favorites: z.array(favoriteKeySchema),
    snippets: z.array(snippetSchema),
  })
  .strict();
export type BackupData = z.infer<typeof backupSchema>;

export interface UserData {
  preferences: Preferences;
  favorites: string[];
  snippets: Snippet[];
}

export function createBackup(
  preferences: Preferences,
  favorites: string[],
  snippets: Snippet[],
): BackupData {
  return {
    version: BACKUP_VERSION,
    preferences,
    favorites,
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

/** Additive merge: current settings and snippets are kept; missing data is added. */
export function mergeUserData(current: UserData, incoming: UserData): UserData {
  const snippets = [...current.snippets];
  const knownIds = new Set(snippets.map((snippet) => snippet.id));

  for (const snippet of incoming.snippets) {
    if (knownIds.has(snippet.id)) continue;
    snippets.push(snippet);
    knownIds.add(snippet.id);
  }

  return {
    preferences: current.preferences,
    favorites: uniqueStrings([...current.favorites, ...incoming.favorites]),
    snippets,
  };
}

export function mergeBackup(current: UserData, backup: BackupData): UserData {
  return mergeUserData(current, {
    preferences: backup.preferences,
    favorites: backup.favorites,
    snippets: backup.snippets,
  });
}

export function backupToUserData(backup: BackupData): UserData {
  return {
    preferences: backup.preferences,
    favorites: backup.favorites,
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

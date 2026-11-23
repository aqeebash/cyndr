import { z } from 'zod';
import { collectionSchema, type Collection } from './collections';
import { favoriteKeySchema } from './favorites';
import { preferencesSchema, type Preferences } from './preferences';
import { isSearchHistory, type SearchEntry } from './searchHistory';
import { snippetSchema, type Snippet } from './snippets';
import { templateSchema, type Template } from './templates';
import { workflowSchema, type Workflow } from './workflows';

export const BACKUP_VERSION = 3;

/** Guards against reading an unbounded file into memory during import. */
export const MAX_BACKUP_BYTES = 25 * 1024 * 1024;

export function assertBackupSize(bytes: number): void {
  if (bytes > MAX_BACKUP_BYTES) {
    throw new Error('Backup file is too large (maximum 25 MB).');
  }
}

const searchEntrySchema = z
  .object({ term: z.string().min(1), count: z.number(), at: z.string() })
  .strict();

const legacyBackupSchema = z
  .object({
    version: z.literal(2),
    preferences: preferencesSchema,
    favorites: z.array(favoriteKeySchema),
    snippets: z.array(snippetSchema),
  })
  .strict();

export const backupSchema = z
  .object({
    version: z.literal(BACKUP_VERSION),
    preferences: preferencesSchema,
    favorites: z.array(favoriteKeySchema),
    snippets: z.array(snippetSchema),
    templates: z.array(templateSchema).optional(),
    collections: z.array(collectionSchema).optional(),
    workflows: z.array(workflowSchema).optional(),
    searchHistory: z.array(searchEntrySchema).optional(),
    usage: z.record(z.string(), z.number()).optional(),
  })
  .strict();
export type BackupData = z.infer<typeof backupSchema>;

export interface UserData {
  preferences: Preferences;
  favorites: string[];
  snippets: Snippet[];
  templates?: Template[];
  collections?: Collection[];
  workflows?: Workflow[];
  searchHistory?: SearchEntry[];
  usage?: Record<string, number>;
}

export interface BackupExtras {
  templates?: Template[];
  collections?: Collection[];
  workflows?: Workflow[];
  searchHistory?: SearchEntry[];
  usage?: Record<string, number>;
}

export function createBackup(
  preferences: Preferences,
  favorites: string[],
  snippets: Snippet[],
  extras: BackupExtras = {},
): BackupData {
  return {
    version: BACKUP_VERSION,
    preferences,
    favorites,
    snippets,
    templates: extras.templates ?? [],
    collections: extras.collections ?? [],
    workflows: extras.workflows ?? [],
    searchHistory: extras.searchHistory ?? [],
    usage: extras.usage ?? {},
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
  if (result.success) return result.data;

  const legacy = legacyBackupSchema.safeParse(value);
  if (legacy.success) {
    // v2 backups contained only preferences, favorites and snippets.
    return createBackup(legacy.data.preferences, legacy.data.favorites, legacy.data.snippets);
  }

  if (
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    value.version !== BACKUP_VERSION &&
    result.error.issues.some((issue) => issue.path[0] === 'version')
  ) {
    throw new Error(`Unsupported backup version. Expected version ${BACKUP_VERSION}.`);
  }

  const details = result.error.issues
    .map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`)
    .join('; ');
  throw new Error(`Invalid backup file: ${details}`);
}

function uniqueStrings(values: string[]): string[] {
  return [...new Set(values)];
}

function mergeById<T extends { id: string }>(current: T[] = [], incoming: T[] = []): T[] {
  const result = [...current];
  const knownIds = new Set(result.map((item) => item.id));
  for (const item of incoming) {
    if (knownIds.has(item.id)) continue;
    result.push(item);
    knownIds.add(item.id);
  }
  return result;
}

/** Additive merge: current settings and existing ids are kept; missing data is added. */
export function mergeUserData(current: UserData, incoming: UserData): UserData {
  return {
    preferences: current.preferences,
    favorites: uniqueStrings([...current.favorites, ...incoming.favorites]),
    snippets: mergeById(current.snippets, incoming.snippets),
    templates: mergeById(current.templates, incoming.templates),
    collections: mergeById(current.collections, incoming.collections),
    workflows: mergeById(current.workflows, incoming.workflows),
    searchHistory: (() => {
      const result = [...(current.searchHistory ?? [])];
      const known = new Set(result.map((entry) => entry.term.toLowerCase()));
      for (const entry of incoming.searchHistory ?? []) {
        if (known.has(entry.term.toLowerCase())) continue;
        result.push(entry);
        known.add(entry.term.toLowerCase());
      }
      return result;
    })(),
    usage: { ...incoming.usage, ...current.usage },
  };
}

export function mergeBackup(current: UserData, backup: BackupData): UserData {
  return mergeUserData(current, backupToUserData(backup));
}

export function backupToUserData(backup: BackupData): UserData {
  return {
    preferences: backup.preferences,
    favorites: backup.favorites,
    snippets: backup.snippets,
    templates: backup.templates ?? [],
    collections: backup.collections ?? [],
    workflows: backup.workflows ?? [],
    searchHistory: backup.searchHistory ?? [],
    usage: backup.usage ?? {},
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

export { isSearchHistory };

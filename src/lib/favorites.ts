import { z } from 'zod';
import type { Manager, Task, Variant } from '../data/types';
import { STORAGE_KEY } from './preferences';

export const FAVORITES_STORAGE_KEY = 'cyndr:favorites:v1';

export const taskFavoriteKey = (taskId: string): string => `task:${taskId}`;
export const commandFavoriteKey = (taskId: string, managerId: string): string =>
  `cmd:${taskId}:${managerId}`;

export type FavoriteKey = string;

export const favoriteKeySchema = z.string().refine(
  (key) => /^task:[^:]+$/.test(key) || /^cmd:[^:]+:[^:]+$/.test(key),
  'Invalid favorite key',
);

export function isFavoriteList(value: unknown): value is FavoriteKey[] {
  return z.array(favoriteKeySchema).safeParse(value).success;
}

export function toggleFavorite(list: FavoriteKey[], key: FavoriteKey): FavoriteKey[] {
  return list.includes(key) ? list.filter((item) => item !== key) : [...list, key];
}

export type ParsedFavoriteKey =
  | { kind: 'task'; taskId: string }
  | { kind: 'command'; taskId: string; managerId: string };

export function parseFavoriteKey(key: FavoriteKey): ParsedFavoriteKey | null {
  const separator = key.indexOf(':');
  if (separator < 0) return null;

  const prefix = key.slice(0, separator);
  const rest = key.slice(separator + 1);
  const inner = rest.indexOf(':');

  if (prefix === 'task' && inner < 0 && rest.length > 0) {
    return { kind: 'task', taskId: rest };
  }
  if (prefix === 'cmd' && inner > 0 && inner < rest.length - 1) {
    return { kind: 'command', taskId: rest.slice(0, inner), managerId: rest.slice(inner + 1) };
  }
  return null;
}

export interface FavoriteTaskEntry {
  kind: 'task';
  key: FavoriteKey;
  task: Task;
}

export interface FavoriteCommandEntry {
  kind: 'command';
  key: FavoriteKey;
  task: Task;
  variant: Variant;
  manager?: Manager;
}

export type FavoriteEntry = FavoriteTaskEntry | FavoriteCommandEntry;

/** Resolves stored keys against current data; stale ids are ignored silently. */
export function resolveFavorites(
  keys: FavoriteKey[],
  tasks: Task[],
  managers: Manager[] = [],
): FavoriteEntry[] {
  const entries: FavoriteEntry[] = [];
  const seen = new Set<string>();

  for (const key of keys) {
    if (seen.has(key)) continue;
    const parsed = parseFavoriteKey(key);
    if (!parsed) continue;

    const task = tasks.find((candidate) => candidate.id === parsed.taskId);
    if (!task) continue;

    if (parsed.kind === 'task') {
      seen.add(key);
      entries.push({ kind: 'task', key, task });
      continue;
    }

    const variant = task.variants.find((candidate) => candidate.manager === parsed.managerId);
    if (!variant) continue;

    seen.add(key);
    entries.push({
      kind: 'command',
      key,
      task,
      variant,
      manager: managers.find((candidate) => candidate.id === parsed.managerId),
    });
  }

  return entries;
}

export function countValidFavorites(
  keys: FavoriteKey[],
  tasks: Task[],
  managers: Manager[] = [],
): number {
  return resolveFavorites(keys, tasks, managers).length;
}

/** One-time migration from the old preferences shape; unknown keys are otherwise ignored. */
export function migrateLegacyFavorites(): FavoriteKey[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return [];
    const record = parsed as Record<string, unknown>;
    const oldTasks = Array.isArray(record.favoriteTasks) ? record.favoriteTasks : [];
    const oldCommands = Array.isArray(record.favoriteCommands) ? record.favoriteCommands : [];

    return [
      ...new Set([
        ...oldTasks.filter((key): key is string => typeof key === 'string').map(taskFavoriteKey),
        ...oldCommands
          .filter((key): key is string => typeof key === 'string')
          .map((key) => `cmd:${key}`),
      ]),
    ].filter((key) => isFavoriteList([key]));
  } catch {
    return [];
  }
}

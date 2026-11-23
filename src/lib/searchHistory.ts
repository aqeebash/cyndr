import { z } from 'zod';

export const SEARCH_HISTORY_STORAGE_KEY = 'cyndr:search-history:v1';
export const USAGE_STORAGE_KEY = 'cyndr:usage:v1';

const searchEntrySchema = z
  .object({ term: z.string().min(1), count: z.number(), at: z.string() })
  .strict();

export interface SearchEntry {
  term: string;
  count: number;
  at: string;
}

export function isSearchHistory(value: unknown): value is SearchEntry[] {
  return z.array(searchEntrySchema).safeParse(value).success;
}

export function isUsageMap(value: unknown): value is Record<string, number> {
  return z.record(z.string(), z.number()).safeParse(value).success;
}

/** Keep the most recent 20 searches, with a local frequency count. */
export function recordSearch(history: SearchEntry[], rawTerm: string): SearchEntry[] {
  const term = rawTerm.trim();
  if (term.length < 2) return history;
  const now = new Date().toISOString();
  const existing = history.find((entry) => entry.term.toLowerCase() === term.toLowerCase());
  const updated: SearchEntry = existing
    ? { ...existing, count: existing.count + 1, at: now }
    : { term, count: 1, at: now };
  return [updated, ...history.filter((entry) => entry !== existing)].slice(0, 20);
}

export function recordUsage(usage: Record<string, number>, key: string): Record<string, number> {
  return { ...usage, [key]: (usage[key] ?? 0) + 1 };
}

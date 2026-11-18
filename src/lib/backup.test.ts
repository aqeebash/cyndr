import { describe, expect, it } from 'vitest';
import { tasks } from '../data';
import { BACKUP_VERSION, createBackup, mergeBackup, parseBackup, serializeBackup } from './backup';
import { DEFAULT_PREFERENCES } from './preferences';
import type { Snippet } from './snippets';

const command = tasks[0]?.variants[0]?.command ?? '';
if (!command) throw new Error('Missing bundled command fixture');

function snippet(id: string, title: string): Snippet {
  return {
    id,
    title,
    command,
    note: 'User note',
    tags: ['local'],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('backup validation', () => {
  it('round-trips all user data with a version field', () => {
    const preferences = {
      ...DEFAULT_PREFERENCES,
      favoriteTasks: ['install-frozen'],
      theme: 'dark' as const,
    };
    const snippets = [snippet('a', 'My first command')];
    const backup = createBackup(preferences, snippets);

    expect(backup.version).toBe(BACKUP_VERSION);
    expect(parseBackup(serializeBackup(backup))).toEqual(backup);
  });

  it('rejects malformed JSON with a clear error', () => {
    expect(() => parseBackup('{not json')).toThrow(/not valid JSON/);
  });

  it('rejects an unsupported version', () => {
    const backup = { ...createBackup(DEFAULT_PREFERENCES, []), version: 2 };

    expect(() => parseBackup(JSON.stringify(backup))).toThrow(/Unsupported backup version/);
  });

  it('rejects invalid preferences and snippets', () => {
    const badPreferences = {
      ...createBackup(DEFAULT_PREFERENCES, []),
      preferences: { ...DEFAULT_PREFERENCES, theme: 'neon' },
    };
    expect(() => parseBackup(JSON.stringify(badPreferences))).toThrow(/preferences.theme/);

    const badSnippet = createBackup(DEFAULT_PREFERENCES, [snippet('a', 'My command')]);
    badSnippet.snippets[0].command = '';
    expect(() => parseBackup(JSON.stringify(badSnippet))).toThrow(/snippets.0.command/);
  });

  it('rejects unknown top-level fields', () => {
    const backup = { ...createBackup(DEFAULT_PREFERENCES, []), extra: true };

    expect(() => parseBackup(JSON.stringify(backup))).toThrow(/Invalid backup file/);
  });
});

describe('mergeBackup', () => {
  it('adds missing data without overwriting current settings or snippets', () => {
    const localSnippet = snippet('a', 'Local command');
    const current = {
      preferences: {
        ...DEFAULT_PREFERENCES,
        favoriteTasks: ['install-frozen'],
        favoriteCommands: ['install-frozen:npm'],
        preferredManagers: ['npm'],
        theme: 'light' as const,
        hideUnverified: true,
      },
      snippets: [localSnippet],
    };
    const incoming = createBackup(
      {
        ...DEFAULT_PREFERENCES,
        favoriteTasks: ['install-frozen', 'cache-clear'],
        favoriteCommands: ['install-frozen:npm', 'cache-clear:pnpm'],
        preferredManagers: ['pnpm'],
        theme: 'dark',
        hideUnverified: false,
      },
      [{ ...localSnippet, title: 'Imported command' }, snippet('b', 'New command')],
    );

    const merged = mergeBackup(current, incoming);

    expect(merged.preferences.favoriteTasks).toEqual(['install-frozen', 'cache-clear']);
    expect(merged.preferences.favoriteCommands).toEqual(['install-frozen:npm', 'cache-clear:pnpm']);
    expect(merged.preferences.preferredManagers).toEqual(['npm', 'pnpm']);
    expect(merged.preferences.theme).toBe('light');
    expect(merged.preferences.hideUnverified).toBe(true);
    expect(merged.snippets).toEqual([localSnippet, snippet('b', 'New command')]);
  });
});

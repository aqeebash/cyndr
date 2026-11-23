// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { tasks } from '../data';
import {
  assertBackupSize,
  BACKUP_VERSION,
  createBackup,
  MAX_BACKUP_BYTES,
  mergeBackup,
  parseBackup,
  serializeBackup,
} from './backup';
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

describe('backup size guard', () => {
  it('accepts normal backups and rejects oversized files', () => {
    expect(() => assertBackupSize(1024)).not.toThrow();
    expect(() => assertBackupSize(MAX_BACKUP_BYTES)).not.toThrow();
    expect(() => assertBackupSize(MAX_BACKUP_BYTES + 1)).toThrow(/too large/);
  });
});

describe('backup validation', () => {
  it('round-trips all user data with a version field', () => {
    const preferences = {
      ...DEFAULT_PREFERENCES,
      view: 'list' as const,
      verifiedFilter: 'verified' as const,
      packId: 'node',
    };
    const favorites = ['task:install-frozen', 'cmd:install-frozen:npm'];
    const snippets = [snippet('a', 'My first command')];
    const backup = createBackup(preferences, favorites, snippets);

    expect(backup.version).toBe(BACKUP_VERSION);
    expect(parseBackup(serializeBackup(backup))).toEqual(backup);
  });

  it('rejects malformed JSON with a clear error', () => {
    expect(() => parseBackup('{not json')).toThrow(/not valid JSON/);
  });

  it('rejects an unsupported version', () => {
    const backup = { ...createBackup(DEFAULT_PREFERENCES, [], []), version: BACKUP_VERSION + 1 };

    expect(() => parseBackup(JSON.stringify(backup))).toThrow(/Unsupported backup version/);
  });

  it('migrates a v2 backup without losing user data', () => {
    const legacy = {
      version: 2,
      preferences: DEFAULT_PREFERENCES,
      favorites: ['task:install-frozen'],
      snippets: [snippet('a', 'Legacy command')],
    };
    const migrated = parseBackup(JSON.stringify(legacy));

    expect(migrated.version).toBe(BACKUP_VERSION);
    expect(migrated.favorites).toEqual(legacy.favorites);
    expect(migrated.snippets).toEqual(legacy.snippets);
    expect(migrated.templates).toEqual([]);
    expect(migrated.collections).toEqual([]);
    expect(migrated.workflows).toEqual([]);
  });

  it('rejects invalid preferences, favorites and snippets', () => {
    const badPreferences = createBackup(DEFAULT_PREFERENCES, [], []);
    badPreferences.preferences = { ...DEFAULT_PREFERENCES, view: 'grid' as never };
    expect(() => parseBackup(JSON.stringify(badPreferences))).toThrow(/preferences.view/);

    const badFavorite = createBackup(DEFAULT_PREFERENCES, ['invalid-key'], []);
    expect(() => parseBackup(JSON.stringify(badFavorite))).toThrow(/favorites.0/);

    const badSnippet = createBackup(DEFAULT_PREFERENCES, [], [snippet('a', 'My command')]);
    badSnippet.snippets[0].command = '';
    expect(() => parseBackup(JSON.stringify(badSnippet))).toThrow(/snippets.0.command/);
  });

  it('rejects unknown top-level fields', () => {
    const backup = { ...createBackup(DEFAULT_PREFERENCES, [], []), extra: true };

    expect(() => parseBackup(JSON.stringify(backup))).toThrow(/Invalid backup file/);
  });
});

describe('mergeBackup', () => {
  it('adds missing favorites and snippets without overwriting current data', () => {
    const localSnippet = snippet('a', 'Local command');
    const current = {
      preferences: { ...DEFAULT_PREFERENCES, preferredManagers: ['npm'] },
      favorites: ['task:install-frozen'],
      snippets: [localSnippet],
    };
    const incoming = createBackup(
      {
        ...DEFAULT_PREFERENCES,
        view: 'list',
        verifiedFilter: 'verified',
        preferredManagers: ['pnpm'],
      },
      ['task:install-frozen', 'cmd:install-frozen:npm'],
      [{ ...localSnippet, title: 'Imported command' }, snippet('b', 'New command')],
    );

    const merged = mergeBackup(current, incoming);

    expect(merged.favorites).toEqual(['task:install-frozen', 'cmd:install-frozen:npm']);
    expect(merged.preferences).toEqual(current.preferences);
    expect(merged.snippets).toEqual([localSnippet, snippet('b', 'New command')]);
  });
});

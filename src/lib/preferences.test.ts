import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PREFERENCES,
  isPreferences,
  preferencesSchema,
  readNormalizedPreferences,
  STORAGE_KEY,
} from './preferences';
import { isFavoriteList, taskFavoriteKey, commandFavoriteKey, parseFavoriteKey } from './favorites';

describe('preferences', () => {
  it('accepts new preferences and fills missing fields with defaults', () => {
    expect(isPreferences(DEFAULT_PREFERENCES)).toBe(true);
    expect(isPreferences({ view: 'list', verifiedFilter: 'verified' })).toBe(false);
    expect(preferencesSchema.parse({ view: 'list' })).toEqual({
      view: 'list',
      verifiedFilter: 'all',
      packId: 'js',
      searchAllPacks: false,
      preferredManagers: [],
    });
  });

  it('ignores old keys such as theme and hideUnverified without crashing', () => {
    const old = {
      theme: 'light',
      hideUnverified: true,
      favoriteTasks: ['install-frozen'],
      favoriteCommands: ['install-frozen:npm'],
    };

    expect(isPreferences(old)).toBe(false);
    expect(preferencesSchema.parse(old)).toEqual(DEFAULT_PREFERENCES);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(old));
    expect(readNormalizedPreferences()).toEqual(DEFAULT_PREFERENCES);
    localStorage.clear();
  });

  it('migrates the old verifiedOnly switch to the three-state filter', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ view: 'cards', verifiedOnly: true, preferredManagers: [] }),
    );

    expect(readNormalizedPreferences()).toEqual({
      ...DEFAULT_PREFERENCES,
      verifiedFilter: 'verified',
    });
    localStorage.clear();
  });
});

describe('favorites', () => {
  it('uses typed task and command keys', () => {
    expect(taskFavoriteKey('t1')).toBe('task:t1');
    expect(commandFavoriteKey('t1', 'npm')).toBe('cmd:t1:npm');
    expect(parseFavoriteKey('cmd:t1:npm')).toEqual({
      kind: 'command',
      taskId: 't1',
      managerId: 'npm',
    });
    expect(isFavoriteList(['task:t1', 'cmd:t1:npm'])).toBe(true);
    expect(isFavoriteList(['t1', 'nonsense'])).toBe(false);
  });
});

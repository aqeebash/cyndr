// @vitest-environment node
import type { VersionInfo } from '../data/types';
import { describe, expect, it } from 'vitest';
import { versionCompatibility } from './versionCompat';

const version: VersionInfo = {
  introduced: '2.0',
  deprecated: '5.0',
  removed: '6.0',
  lastVerified: '4.2',
};

describe('version compatibility', () => {
  it.each([
    ['4.2', 'verified-selected'],
    ['4.1', 'verified-other'],
    ['1.9', 'unsupported'],
    ['5.1', 'deprecated'],
    ['6.0', 'removed'],
  ])('maps %s to %s', (selected, state) => {
    expect(versionCompatibility(version, selected).state).toBe(state);
  });

  it('reports unknown compatibility instead of assuming support', () => {
    expect(versionCompatibility(undefined, '1.0').state).toBe('unknown');
    expect(versionCompatibility(version, undefined).state).toBe('unknown');
  });
});

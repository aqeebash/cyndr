import { describe, expect, it } from 'vitest';
import type { Manager, Variant } from '../data/types';
import { sortVariants } from './ranking';

const managers: Manager[] = [
  {
    id: 'bun',
    name: 'Bun',
    kind: 'runtime',
    runner: 'bunx',
    speedRank: 1,
    website: 'https://bun.sh',
  },
  {
    id: 'pnpm',
    name: 'pnpm',
    kind: 'package-manager',
    runner: 'pnpm dlx',
    speedRank: 2,
    website: 'https://pnpm.io',
  },
  {
    id: 'npm',
    name: 'npm',
    kind: 'package-manager',
    runner: 'npx',
    speedRank: 4,
    website: 'https://docs.npmjs.com',
  },
];

const variants: Variant[] = [
  { manager: 'npm', command: 'npm install' },
  { manager: 'pnpm', command: 'pnpm install' },
  { manager: 'bun', command: 'bun install' },
];

describe('sortVariants', () => {
  it('sorts by manager speed rank when there are no overrides', () => {
    expect(sortVariants(variants, managers).map((variant) => variant.manager)).toEqual([
      'bun',
      'pnpm',
      'npm',
    ]);
  });

  it('prefers a variant speed rank over the manager default', () => {
    const withOverride: Variant[] = [{ manager: 'npm', command: 'npm install', speedRank: 0 }];

    expect(sortVariants([...withOverride, ...variants], managers)[0]?.speedRank).toBe(0);
  });

  it('puts a preferred manager first', () => {
    expect(sortVariants(variants, managers, ['npm']).map((variant) => variant.manager)).toEqual([
      'npm',
      'bun',
      'pnpm',
    ]);
  });

  it('respects the order of multiple preferred managers', () => {
    expect(
      sortVariants(variants, managers, ['npm', 'pnpm']).map((variant) => variant.manager),
    ).toEqual(['npm', 'pnpm', 'bun']);
  });

  it('is stable for ties', () => {
    const tied: Variant[] = [
      { manager: 'pnpm', command: 'first', speedRank: 1 },
      { manager: 'bun', command: 'second', speedRank: 1 },
      { manager: 'npm', command: 'third', speedRank: 1 },
    ];

    expect(sortVariants(tied, managers).map((variant) => variant.command)).toEqual([
      'first',
      'second',
      'third',
    ]);
  });

  it('sorts unknown managers last', () => {
    const withUnknown: Variant[] = [
      { manager: 'missing', command: 'missing command' },
      { manager: 'npm', command: 'npm install' },
    ];

    expect(sortVariants(withUnknown, managers).map((variant) => variant.manager)).toEqual([
      'npm',
      'missing',
    ]);
  });

  it('does not mutate the input array', () => {
    const original = [...variants];

    sortVariants(variants, managers);

    expect(variants).toEqual(original);
  });
});

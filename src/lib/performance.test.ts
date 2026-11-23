// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { categories, managers, packs, tasks } from '../data';
import { buildIndex, search } from '../search';
import { selectTasks, type SelectorInput } from './selectTasks';

interface Stats {
  n: number;
  mean: number;
  p50: number;
  p95: number;
  max: number;
}

function stats(samples: number[]): Stats {
  const sorted = [...samples].sort((left, right) => left - right);
  const sum = sorted.reduce((total, value) => total + value, 0);
  return {
    n: sorted.length,
    mean: +(sum / sorted.length).toFixed(4),
    p50: +sorted[Math.floor(sorted.length * 0.5)].toFixed(4),
    p95: +sorted[Math.floor(sorted.length * 0.95)].toFixed(4),
    max: +sorted[sorted.length - 1].toFixed(4),
  };
}

function time(sample: () => void): number {
  const start = performance.now();
  sample();
  return performance.now() - start;
}

const queries = [
  'frozen lockfile',
  'ci install',
  'clear cache',
  'bunx',
  'uninstall',
  'workspace',
  'git rebase',
  'aws s3 sync',
  'kubectl logs',
  'docker compose up',
];

const selectorInput: SelectorInput = {
  filters: {
    view: 'browse',
    query: '',
    managers: [],
    category: null,
    verifiedFilter: 'all',
    packId: 'all',
  },
  managers,
  categories,
  packs,
  tasks,
  snippets: [],
  favorites: [],
};

describe('performance probe', () => {
  it('measures search index build and query latency', () => {
    for (let i = 0; i < 5; i++) buildIndex(tasks);
    const builds = Array.from({ length: 5 }, () => time(() => buildIndex(tasks)));

    const index = buildIndex(tasks);
    for (let i = 0; i < 20; i++) for (const query of queries) search(query, { index });

    const shared: number[] = [];
    const rebuilt: number[] = [];
    for (let round = 0; round < 20; round++) {
      for (const query of queries) {
        shared.push(time(() => search(query, { index })));
        rebuilt.push(time(() => search(query, { tasks })));
      }
    }

    const result = {
      tasks: tasks.length,
      indexBuildMs: stats(builds),
      querySharedIndexMs: stats(shared),
      queryRebuiltIndexMs: stats(rebuilt),
    };
    console.log(`[PERF] search ${JSON.stringify(result)}`);
    expect(result.querySharedIndexMs.mean).toBeLessThan(50);
    expect(result.indexBuildMs.p95).toBeLessThan(1000);
  }, 30_000);

  it('measures selectTasks with a query at bundled and 2x scale', () => {
    const scaled = tasks.flatMap((task, i) => [task, { ...task, id: `${task.id}-dup-${i}` }]);

    function measure(dataset: typeof tasks) {
      const input: SelectorInput = {
        ...selectorInput,
        tasks: dataset,
        filters: { ...selectorInput.filters, query: 'install' },
      };
      for (let i = 0; i < 10; i++) selectTasks(input);
      const samples = Array.from({ length: 30 }, () => time(() => selectTasks(input)));
      return stats(samples);
    }

    const bundled = measure(tasks);
    const doubled = measure(scaled);
    console.log(
      `[PERF] selectTasks bundled=${JSON.stringify(bundled)} scaled=${JSON.stringify(doubled)}`,
    );
    expect(bundled.p95).toBeLessThan(1000);
  }, 60_000);
});

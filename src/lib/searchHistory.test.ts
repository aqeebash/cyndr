// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { recordSearch, recordUsage } from './searchHistory';

describe('local search history', () => {
  it('records recent searches with a frequency count', () => {
    const first = recordSearch([], 'git branch');
    const second = recordSearch(first, 'Git Branch');
    expect(second).toHaveLength(1);
    expect(second[0]?.count).toBe(2);
    expect(second[0]?.term).toBe('git branch');
  });

  it('ignores very short and blank queries', () => {
    expect(recordSearch([], 'a')).toEqual([]);
    expect(recordSearch([], '   ')).toEqual([]);
  });

  it('keeps usage counts local', () => {
    expect(recordUsage({ 'task:a': 3 }, 'task:a')).toEqual({ 'task:a': 4 });
  });
});

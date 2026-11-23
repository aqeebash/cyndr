import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocalStorage } from './useLocalStorage';

const KEY = 'cyndr:test-preferences';

interface Count {
  count: number;
}

function isCount(value: unknown): value is Count {
  return (
    typeof value === 'object' &&
    value !== null &&
    'count' in value &&
    typeof (value as { count: unknown }).count === 'number'
  );
}

describe('useLocalStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('uses the fallback when nothing is stored', () => {
    const { result } = renderHook(() => useLocalStorage(KEY, { count: 0 }));

    expect(result.current[0]).toEqual({ count: 0 });
  });

  it('evaluates a lazy fallback only on the initial read', () => {
    const fallback = vi.fn(() => ({ count: 3 }));
    const { result, rerender } = renderHook(() => useLocalStorage(KEY, fallback));

    expect(result.current[0]).toEqual({ count: 3 });
    rerender();
    expect(fallback).toHaveBeenCalledTimes(1);
  });

  it('reads a valid stored value and survives a remount', () => {
    localStorage.setItem(KEY, JSON.stringify({ count: 7 }));
    const first = renderHook(() => useLocalStorage(KEY, { count: 0 }, isCount));

    expect(first.result.current[0]).toEqual({ count: 7 });

    act(() => first.result.current[1]({ count: 9 }));
    expect(JSON.parse(localStorage.getItem(KEY) ?? 'null')).toEqual({ count: 9 });

    first.unmount();
    const second = renderHook(() => useLocalStorage(KEY, { count: 0 }, isCount));
    expect(second.result.current[0]).toEqual({ count: 9 });
  });

  it('falls back when stored JSON is malformed or has the wrong shape', () => {
    localStorage.setItem(KEY, '{not json');
    const malformed = renderHook(() => useLocalStorage(KEY, { count: 0 }, isCount));
    expect(malformed.result.current[0]).toEqual({ count: 0 });

    localStorage.setItem(KEY, JSON.stringify({ count: 'nope' }));
    const wrongShape = renderHook(() => useLocalStorage(KEY, { count: 3 }, isCount));
    expect(wrongShape.result.current[0]).toEqual({ count: 3 });
  });

  it('returns the fallback when localStorage.getItem throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });

    const { result } = renderHook(() => useLocalStorage(KEY, 'fallback'));

    expect(result.current[0]).toBe('fallback');
  });

  it('keeps updates in memory when localStorage.setItem throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });

    const { result } = renderHook(() => useLocalStorage(KEY, 0));

    act(() => result.current[1](5));

    expect(result.current[0]).toBe(5);
  });

  it('supports functional updates', () => {
    const { result } = renderHook(() => useLocalStorage(KEY, { count: 1 }));

    act(() => result.current[1]((current) => ({ count: current.count + 1 })));

    expect(result.current[0]).toEqual({ count: 2 });
  });
});

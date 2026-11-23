import { useCallback, useEffect, useState } from 'react';

export function readStoredValue<T>(
  key: string,
  fallback: T,
  isValid?: (value: unknown) => value is T,
): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;

    const parsed: unknown = JSON.parse(raw);
    return isValid && !isValid(parsed) ? fallback : (parsed as T);
  } catch {
    return fallback;
  }
}

export function writeStoredValue<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be disabled or full; keep the value in memory for this session.
  }
}

/** Tiny typed localStorage hook. Reads and writes never throw. */
export function useLocalStorage<T>(
  key: string,
  initialValue: T | (() => T),
  isValid?: (value: unknown) => value is T,
) {
  const [value, setValue] = useState<T>(() =>
    readStoredValue(
      key,
      typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue,
      isValid,
    ),
  );

  useEffect(() => {
    writeStoredValue(key, value);
  }, [key, value]);

  const update = useCallback((next: T | ((current: T) => T)) => {
    setValue((current) =>
      typeof next === 'function' ? (next as (current: T) => T)(current) : next,
    );
  }, []);

  return [value, update] as const;
}

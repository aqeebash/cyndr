import { afterEach, describe, expect, it } from 'vitest';
import { isTauri } from './tauri';

const INTERNALS = '__TAURI_INTERNALS__';

describe('isTauri', () => {
  afterEach(() => {
    Reflect.deleteProperty(window, INTERNALS);
  });

  it('returns false in a browser', () => {
    expect(isTauri()).toBe(false);
  });

  it('returns true when the Tauri internals global is present', () => {
    Object.defineProperty(window, INTERNALS, { configurable: true, value: {} });
    expect(isTauri()).toBe(true);
  });
});

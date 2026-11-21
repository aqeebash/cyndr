import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Download, Folder } from 'lucide-react';
import { categoryIcon, categoryIconElement } from './categoryIcons';

describe('category icons', () => {
  it('resolves known lucide names', () => {
    expect(categoryIcon('download')).toBe(Download);
    expect(categoryIcon('hexagon')).toBeDefined();
    expect(categoryIcon('hammer')).toBeDefined();
    expect(categoryIcon('server')).toBeDefined();
    expect(categoryIcon('scale')).toBeDefined();
    expect(categoryIcon('wrench')).toBeDefined();
  });

  it('falls back to Folder for unknown or missing names', () => {
    expect(categoryIcon('not-a-real-icon')).toBe(Folder);
    expect(categoryIcon('')).toBe(Folder);
    expect(categoryIcon(undefined)).toBe(Folder);
    expect(() => render(categoryIconElement('not-a-real-icon'))).not.toThrow();
  });
});

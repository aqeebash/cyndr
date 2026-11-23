// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

function read(relativePath: string): string {
  return readFileSync(new URL(relativePath, import.meta.url), 'utf8');
}

describe('dark-only theme', () => {
  it('defines one dark token set with no light-mode switches', () => {
    const tokens = read('./tokens.css');
    const indexCss = read('../index.css');

    expect(tokens).toContain('color-scheme: dark');
    expect(tokens).not.toMatch(/\.dark\s*\{/);
    expect(tokens).not.toContain('#e9e9e7');
    expect(indexCss).not.toContain('@custom-variant dark');
    expect(indexCss).not.toContain('color-scheme: light');
    expect(indexCss).not.toContain('prefers-color-scheme');
  });

  it('uses dark browser and PWA metadata', () => {
    const html = read('../../index.html');
    const vite = read('../../vite.config.ts');

    expect(html).toContain('<meta name="color-scheme" content="dark" />');
    expect(html).toContain('<meta name="theme-color" content="#0e0e0d" />');
    expect(html).not.toContain('#e9e9e7');
    expect(vite).toContain("theme_color: '#0e0e0d'");
    expect(vite).toContain("background_color: '#0e0e0d'");
  });
});

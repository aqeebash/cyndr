/**
 * WCAG contrast check for the dark-only token set.
 * Text/body pairs must reach 4.5:1; meaningful icons, borders and controls 3:1.
 * Keep this list in sync with `src/styles/tokens.css` and component usage.
 */

const TOKENS = {
  bg: '#0e0e0d',
  panel: '#161615',
  card: '#1c1c1b',
  ink: '#f4f4f1',
  ink2: '#b5b5af',
  line: '#2a2a28',
  onSolid: '#111111',
  accent: '#a3c264',
  accentInk: '#b7d27a',
  accentSoft: '#232b16',
  warn: '#ff8576',
  warnSoft: '#34201d',
} as const;

type TokenName = keyof typeof TOKENS;

interface ContrastPair {
  label: string;
  foreground: TokenName;
  background: TokenName;
  minimum: number;
  kind: 'text' | 'icon' | 'border' | 'control';
}

const pairs: ContrastPair[] = [
  { label: 'Primary text on page', foreground: 'ink', background: 'bg', minimum: 4.5, kind: 'text' },
  { label: 'Primary text on panel', foreground: 'ink', background: 'panel', minimum: 4.5, kind: 'text' },
  { label: 'Primary text on card', foreground: 'ink', background: 'card', minimum: 4.5, kind: 'text' },
  { label: 'Primary text on accent tint', foreground: 'ink', background: 'accentSoft', minimum: 4.5, kind: 'text' },
  { label: 'Primary text on warning tint', foreground: 'ink', background: 'warnSoft', minimum: 4.5, kind: 'text' },
  { label: 'Command on code block', foreground: 'ink', background: 'bg', minimum: 4.5, kind: 'text' },
  { label: 'Secondary text on page', foreground: 'ink2', background: 'bg', minimum: 4.5, kind: 'text' },
  { label: 'Secondary text on panel', foreground: 'ink2', background: 'panel', minimum: 4.5, kind: 'text' },
  { label: 'Secondary text on card', foreground: 'ink2', background: 'card', minimum: 4.5, kind: 'text' },
  { label: 'Secondary text on accent tint', foreground: 'ink2', background: 'accentSoft', minimum: 4.5, kind: 'text' },
  { label: 'Secondary text on warning tint', foreground: 'ink2', background: 'warnSoft', minimum: 4.5, kind: 'text' },
  { label: 'Placeholder on card', foreground: 'ink2', background: 'card', minimum: 4.5, kind: 'text' },
  { label: 'Count badge on panel', foreground: 'ink2', background: 'panel', minimum: 4.5, kind: 'text' },
  { label: 'Solid text on ink pill', foreground: 'onSolid', background: 'ink', minimum: 4.5, kind: 'text' },
  { label: 'Toast text on ink pill', foreground: 'onSolid', background: 'ink', minimum: 4.5, kind: 'text' },
  { label: 'Solid text on warning button', foreground: 'onSolid', background: 'warn', minimum: 4.5, kind: 'text' },
  { label: 'Accent badge text', foreground: 'accentInk', background: 'accentSoft', minimum: 4.5, kind: 'text' },
  { label: 'Warning badge text', foreground: 'warn', background: 'warnSoft', minimum: 4.5, kind: 'text' },
  { label: 'Focus ring on page', foreground: 'ink', background: 'bg', minimum: 3, kind: 'control' },
  { label: 'Focus ring on panel', foreground: 'ink', background: 'panel', minimum: 3, kind: 'control' },
  { label: 'Focus ring on card', foreground: 'ink', background: 'card', minimum: 3, kind: 'control' },
  { label: 'Inactive star icon on card', foreground: 'ink2', background: 'card', minimum: 3, kind: 'icon' },
  { label: 'Pin icon on panel', foreground: 'ink2', background: 'panel', minimum: 3, kind: 'icon' },
  { label: 'Caveat warning icon', foreground: 'warn', background: 'warnSoft', minimum: 3, kind: 'icon' },
  { label: 'Fastest row border', foreground: 'accent', background: 'card', minimum: 3, kind: 'border' },
  { label: 'Switch knob when on', foreground: 'onSolid', background: 'ink', minimum: 3, kind: 'control' },
  { label: 'Switch knob when off', foreground: 'ink2', background: 'panel', minimum: 3, kind: 'control' },
];

type Rgb = readonly [number, number, number];

function parseHex(hex: string): Rgb {
  const raw = hex.replace('#', '');
  const expanded =
    raw.length === 3
      ? raw
          .split('')
          .map((character) => character + character)
          .join('')
      : raw;

  if (expanded.length !== 6) throw new Error(`Invalid hex color: ${hex}`);

  const red = Number.parseInt(expanded.slice(0, 2), 16);
  const green = Number.parseInt(expanded.slice(2, 4), 16);
  const blue = Number.parseInt(expanded.slice(4, 6), 16);
  if (![red, green, blue].every(Number.isFinite)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }

  return [red, green, blue];
}

function linearize(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

function relativeLuminance([red, green, blue]: Rgb): number {
  return (
    0.2126 * linearize(red) + 0.7152 * linearize(green) + 0.0722 * linearize(blue)
  );
}

function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(parseHex(foreground));
  const second = relativeLuminance(parseHex(background));
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

const results = pairs.map((pair) => {
  const ratio = contrastRatio(TOKENS[pair.foreground], TOKENS[pair.background]);
  return { ...pair, ratio, pass: ratio >= pair.minimum };
});

console.table(
  results.map((pair) => ({
    Check: pair.label,
    Type: pair.kind,
    Text: TOKENS[pair.foreground],
    Surface: TOKENS[pair.background],
    Minimum: pair.minimum.toFixed(1),
    Ratio: pair.ratio.toFixed(2),
    Result: pair.pass ? 'PASS' : 'FAIL',
  })),
);

const failures = results.filter((pair) => !pair.pass);
if (failures.length > 0) {
  console.error(`Contrast check failed for ${failures.length} pair(s):`);
  for (const pair of failures) {
    console.error(
      `- ${pair.label}: ${pair.ratio.toFixed(2)}:1 (minimum ${pair.minimum.toFixed(1)}:1)`,
    );
  }
  process.exitCode = 1;
} else {
  console.log(`Contrast check passed: ${results.length} pairs meet their minimum.`);
}

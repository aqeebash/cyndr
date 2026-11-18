# UI_PROMPT.md — visual design pass for Cyndr

Superseded where FIX_PROMPT.md differs (dark only, layout, right panel).

A standalone prompt for opencode (Big Pickle). It is separate from `PROMPTS.md` and does not change anything in the starter kit.

**When to run it:** right after Step 4 (UI shell) of `PROMPTS.md`, or after Step 1 if you want the look from the start. It replaces the Inter / JetBrains Mono font choice mentioned in Step 1 with Montserrat / Share Tech Mono.

**Note:** this prompt is written entirely in words, so it works even if your agent cannot see images. If it can, also attach your reference screenshot.

---

## Paste this into opencode

```
Read AGENTS.md and PRD.md first.

TASK: Restyle the existing UI. Visual layer only. Do NOT change data files, search logic, sorting logic, or tests' expectations. Keep every rule in AGENTS.md (offline-first, accessibility, no hardcoded commands, no new dependencies except the font packages named below).

## Design direction

A calm, premium, minimal "fintech dashboard" feel, in the spirit of a modern investing app: warm off-white backdrop, big soft white cards with very large rounded corners, near-black pill buttons, small pill chips with count badges, generous whitespace, one muted olive-green accent, and red used only for warnings. Catchy through restraint: clear hierarchy, one hero element per card, almost no decoration. Do NOT copy any layout 1:1 and do not use real estate, finance or map imagery. This is a developer command reference.

## Fonts (both free for commercial use, SIL Open Font License)

- UI text: Montserrat. Install `@fontsource-variable/montserrat` and use the variable font with weights 400, 500, 600, 700.
- Commands and code only: Share Tech Mono. Install `@fontsource/share-tech-mono` (it has a single weight, 400).
- Remove the Inter and JetBrains Mono packages and any references to them.
- Self-host only, no Google Fonts links. Set `font-display: swap`. Expose as Tailwind families `font-sans` (Montserrat) and `font-mono` (Share Tech Mono).
- Share Tech Mono is light and slightly narrow, so set commands at 15px minimum with letter-spacing 0.01em and full-contrast ink color. Never use it for headings or labels.

Type scale (Montserrat unless noted):
- Page title: 32px / 700, letter-spacing -0.02em
- Subtitle under title: 15px / 500, muted
- Card title: 18px / 600
- Body and notes: 14px / 500, muted (ink-2)
- Chips, buttons, tabs: 14px / 500 (selected 600)
- Counts in badges: 12px / 600
- Section labels in sidebar: 13px / 600, uppercase not needed
- Commands: Share Tech Mono 15-16px / 400

## Design tokens

Create `src/styles/tokens.css` with CSS variables, wire them into the Tailwind theme (colors, radii, shadows) and use them everywhere. No raw hex values in components.

Light theme:
--bg: #E9E9E7        (app backdrop)
--panel: #F4F4F2     (sidebar, panels)
--card: #FFFFFF      (cards)
--ink: #111111       (primary text, solid buttons)
--ink-2: #5F5F5B     (secondary text)
--ink-3: #8E8E89     (decorative only, never for essential text)
--line: #E3E3E0      (hairlines)
--on-solid: #FFFFFF  (text on solid black buttons)
--accent: #6E8B3D    (olive green: fills, dots, active indicators)
--accent-ink: #4F6B22 (olive for small text, passes contrast)
--accent-soft: #E6EDD9
--warn: #C9392B      (red, text and icons for warnings)
--warn-soft: #FBE7E4

Dark theme (follows system, user can override):
--bg: #0E0E0D  --panel: #161615  --card: #1C1C1B
--ink: #F4F4F1  --ink-2: #B5B5AF  --ink-3: #8A8A84  --line: #2A2A28
--on-solid: #111111 (solid buttons become light with dark text)
--accent: #A3C264  --accent-ink: #B7D27A  --accent-soft: #232B16
--warn: #FF8576  --warn-soft: #34201D

Shape and depth:
- Radii: page panels 28px, cards 24px, inner rows 16px, buttons/chips/inputs fully rounded (9999px).
- Shadows: almost none. Cards sit on the backdrop with a 1px --line border plus `0 1px 2px rgba(0,0,0,0.04)`. No heavy drop shadows.
- Spacing on an 8px grid. Card padding 20-24px. Gap between cards 16px.
- Icons: lucide-react, 18px, stroke width 1.75, one consistent set.

## Layout (desktop, 1100px and wider)

1. Left icon rail (72px wide, --bg background): app logo mark on top (a black rounded square with a simple "{ }" or ">_" glyph, drawn as inline SVG), a few icon-only buttons (Browse, Favorites, My commands, Settings) with the active one as a solid black circle with a white icon, theme toggle at the bottom. Every icon button has an aria-label and a tooltip.
2. Category sidebar (260px, --panel, 28px radius, inset from the edges): heading "Categories" at 20px/700. List of categories, each a pill row with icon, name and a muted count on the right. The active row is white (--card) with the hairline border and font-weight 600. Below it, a "Your managers" block: a compact list of the manager toggles (monogram square + name) so the user picks which managers to show.
3. Main area: 
   - Header row: page title "Commands" (or the active category name) with the subtitle "Search by task. Every command is copy-ready." On the right, a large pill search input (min 360px, search icon, placeholder "Search tasks or commands", a small `/` key hint chip on the right) and a solid black pill button "Favorites 3" with a count badge.
   - Filter row inside a soft rounded container: manager filter chips as pills with count badges (e.g. "All 67", "npm 60", "pnpm 55", ...). The selected chip is solid black with white text and a lighter count badge. On the far right: a "Sort: Typical speed" pill with an info icon (opens the disclaimer popover from PRD.md) and a segmented control "Cards | List" (selected segment white with hairline, unselected transparent).
   - Results grid: two columns of task cards on wide screens, one column below 900px.
4. Optional right panel (only at 1400px and wider, hide below): "Favorites" panel with the user's starred commands as compact rows with copy buttons. If no favorites, a short friendly empty state. Do not build this if favorites are not implemented yet.

## Task card

- Rounded white card, 24px radius, 20-24px padding.
- Top row: category pill (small, --panel background, icon + name) on the left, star (favorite) icon button on the right.
- Title 18px/600, one-line description in ink-2 below it (clamp to 2 lines).
- Variant list below, one row per variant, each row is a rounded 16px container with --panel background:
  - Left: manager monogram badge, a 32px rounded square with 2 letters (np, pn, yr, bn, dn...), neutral tinted background, no brand logos.
  - Middle: the command in Share Tech Mono, wrapping or horizontally scrolling cleanly. Optional note below in 13px ink-2.
  - Right: a copy button, pill-shaped. Default is a quiet outline "Copy" with a copy icon. On the FIRST (fastest) row, make it a solid black pill. On click it switches to a check icon and "Copied" for 1.5s with a subtle scale/fade (respect prefers-reduced-motion).
  - The first row also gets a small olive "Fastest" pill (--accent-soft background, --accent-ink text) with a tiny lightning icon, and a faint olive left indicator. Other rows show a tiny 4-dot "typical speed" meter built from the managers' speedRank, decorative with an accessible text alternative.
  - `minVersion` shows as a small neutral pill like "v4+". `caveat` shows as a small pill with a warning icon in --warn on --warn-soft, with the full text in a tooltip and also available to screen readers.
- Unverified tasks show a small dashed-outline pill "Unverified" in the card header (dashed border, ink-2 text). Respect the hide-unverified setting.
- Hover: card border darkens slightly, no movement. Focus-visible: 2px ring in --ink with 2px offset.

## List view

A denser variant: one row per task with title on the left and the fastest command + copy button on the right; expands on click to show all variants using the same variant rows.

## Other components

- Search input: 48px tall, fully rounded, --card background, hairline border, focus ring.
- Chips: 36px tall, fully rounded, count badge in a small circle. Selected = solid --ink background.
- Toast ("New version available" etc.): bottom-center black pill with white text and a small action button.
- Empty state: centered, a simple outlined icon, "No matching commands" in 18px/600, a muted hint "Try a task like frozen lockfile or clear cache", and a ghost pill button "Clear search".
- About dialog and popovers: 24px radius cards, same border and background rules.

## Responsive

- 900-1100px: icon rail stays, category sidebar becomes a collapsible panel.
- Below 900px: hide the rail, show a top bar with logo, search and a menu button. Categories open in a drawer from the left. Filter chips scroll horizontally. Cards are single column. Copy buttons stay at least 44px tall for touch.

## Accessibility and quality

- Text contrast at least 4.5:1 in both themes (use --ink-2 for secondary text, --accent-ink for small olive text, never --ink-3 for essential text).
- Everything keyboard reachable with visible focus rings; icon buttons have aria-labels; copy success is announced via an aria-live region.
- Respect prefers-reduced-motion and keep transitions at 150ms.
- No layout shift when fonts load (set sensible fallbacks: Montserrat -> system-ui, Share Tech Mono -> ui-monospace).
- No images or fonts from the network. The app must still work fully offline.

## Deliverables and checks

1. `src/styles/tokens.css`, updated Tailwind theme, updated global styles, font imports.
2. Restyled components: AppShell, IconRail, CategorySidebar, ManagerToggles, SearchBar, FilterChips, SegmentedControl, TaskCard, VariantRow, CopyButton, Badge, Toast, EmptyState. Split into small files if any file exceeds ~150 lines.
3. Run lint, typecheck, test, validate:data, and build. Fix failures. Update snapshot or component tests only where markup changed, never weaken assertions.
4. Check light and dark theme and widths 390px, 768px, 1280px, 1600px. Describe in your summary exactly what you checked.
5. Commit with "style: new visual design (Montserrat + Share Tech Mono)".
```

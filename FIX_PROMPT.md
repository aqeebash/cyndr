# FIX_PROMPT.md — Cyndr UI repair pass

A standalone spec for opencode (Big Pickle). Save it in the repo root as `FIX_PROMPT.md`. It does not change the starter kit; it supersedes parts of `UI_PROMPT.md` (dark theme only) and one line of `PROMPTS.md` Step 5 ("hide unverified markers" becomes a real "Verified only" filter).

## How to use it

Work phase by phase (Section 6). Start a **fresh session per phase** so the context stays small, and paste only this:

````
Read AGENTS.md, PRD.md and FIX_PROMPT.md fully. Do Phase <N> of FIX_PROMPT.md only. Do not start the next phase. When done, run pnpm lint, typecheck, test, validate:data and build, fix failures, commit with the message given for that phase, and summarize in 5 lines: what changed, what you verified, what is left.
````

If your agent can see images, attach the six screenshots to Phase 0.

---

# 1. Ground rules

- **Scope:** UI, state, styles and tests only. Do NOT edit anything in `data/` (no command text, notes, ids, `verified` values) and do not change `src/search/` ranking behavior except where Section 4 says so.
- **No new dependencies** (AGENTS.md rule). Build the small primitives yourself (popover, switch, segmented control, drawer) with React + Tailwind + lucide-react.
- Keep every AGENTS.md rule: offline-first, no hardcoded commands in components, strict TypeScript, no `any`, accessible.
- Where this file conflicts with `UI_PROMPT.md` or `PRD.md`, this file wins. Update those docs as Section 9 says.
- Fix root causes. Do not paper over layout bugs with fixed pixel heights or `overflow: hidden`.

# 2. What is wrong (from the screenshots)

The app runs at `localhost:5173` in Chrome. The viewport appears to be about 1,190 CSS px wide (the screenshots are 2x). At that width the rail, category sidebar and right panel leave the main column only about 600px, and a hard two-column card grid makes each card about 300px wide. Most visual bugs follow from that.

| # | Problem | Evidence |
| --- | --- | --- |
| P1 | Text is stretched vertically in cards. Each variant row is one horizontal line holding monogram, pill, command, Copy, star and dots, so the command and note squeeze into a ~100px column. `bun install --frozen-lockfile` wraps onto 4 lines, `--production` breaks mid-word ("productio / n"), notes wrap one word per line. | Screenshots 1, 3, 4 |
| P2 | Layout looks scattered: the 4-dot speed meter renders as a vertical column of dots floating beside the star; star, dots and Copy sit at unrelated positions; neighbouring cards start their variant lists at different heights; the thick curved left border on the fastest row looks broken. | 1, 2, 4 |
| P3 | Manager filter chips (All, Bun, pnpm, Yarn v2+, Deno, npm, Yarn Classic, Corepack) do nothing. | 1 to 6 |
| P4 | The Cards / List toggle changes its highlight but the content stays as cards. | 3 |
| P5 | The left rail buttons (Browse, Favorites, My commands) only change their highlight. The Settings gear and the three theme buttons at the bottom of the rail must go. | 2, 3 |
| P6 | "Hide unverified" only hides the small "Unverified" pill. The unverified commands stay visible. It is also ON by default, so the app looks like it works. | 1 vs 5 |
| P7 | Counts disagree: sidebar "All tasks 68", chip "All 67", "68 results". | 1 to 6 |
| P8 | The right "Favorites" panel keeps showing the empty-state text ("Star a command to keep it close at hand.") while it says "2 starred tasks", and never lists the starred items. Browse also repeats the starred tasks in a "Starred tasks" section above the normal list. | 2, 3 |
| P9 | Popovers collide: the "Sort: Typical speed" info popover floats over the chips and results, and stays open behind the settings popover. Neither closes on outside click. | 3, 5, 6 |
| P10 | Hard to read: very small muted text, thin Share Tech Mono at small sizes, a repeated low-contrast line "Variants ordered by typical speed" on every card, a "Caveat" pill with no caveat text, cryptic two-letter monograms with no manager name, a dashed "Unverified" pill that is barely visible, and a native checkbox that does not match the theme. | 1 to 6 |
| P11 | The light theme still exists (theme buttons, `prefers-color-scheme`, `data-theme`). Only dark is wanted. | 1 |
| P12 | "Add command" lives in a popover behind the sliders icon. It must be a card in the right panel below the Favorites card. | 1, 6 |

Likely causes for P3 to P5 (check, do not assume): handlers not wired to state; state changed but not passed to the search/selector; an invisible overlay or popover wrapper intercepting clicks (`pointer-events`, z-index); `managers` option not forwarded to `search()`; view and toggle state stored but never read by the render path.

# 3. Target design

All visual tokens come from `src/styles/tokens.css`. Keep the existing look (rounded panels, near-black and white pills, olive accent). Only the dark token set remains.

## 3.1 App shell and breakpoints (CSS px)

The shell is `h-dvh`; **only the main results area scrolls**. Rail, category sidebar and right panel stay fixed in place (each may scroll internally if its content is taller than the screen). No horizontal page scrollbar at any width.

| Viewport | Layout |
| --- | --- |
| 1100px and up | rail 72 · categories 232 · main fluid (`min-w-0`) · right panel 288. 16px gaps. |
| 800 to 1099 | rail 72 · categories 232 · main fluid. The right panel becomes a slide-over drawer opened from a "Favorites" icon button in the header. |
| under 800 | rail hidden. Top bar: logo, search, menu button. Categories open in a left drawer. A 3-way segmented control (Browse / Favorites / Mine) sits under the search. Favorites and Add command live in a bottom or right drawer. |

Cards grid: `grid-template-columns: repeat(auto-fill, minmax(min(100%, 400px), 1fr))`, gap 16px, `align-items: start`. A card must never be narrower than 360px. This alone gives 1 column at ~1190px, 2 at ~1440px, 3 on very wide screens.

## 3.2 Main header and filter bar

```
Commands                                            (title; changes per view: "Favorites", "My commands")
Search by task. Every command is copy-ready.       (subtitle, single line, never wraps awkwardly)

[ 🔍 Search tasks or commands                  /  ]  [ ★ Favorites 2 ]     <- sticky from here down
[ All 68 ][ Bun 50 ][ pnpm 63 ][ Yarn (v2+) 56 ] ...  (one row, horizontal scroll, no wrapping)
[ ◯ Verified only ]   68 results · Clear filters      Ordered by typical speed ⓘ   [ Cards | List ]
```

- The search row and the two filter rows are **sticky** at the top of the scrolling main area, on an opaque `--bg` background with a bottom hairline. The title and subtitle scroll away.
- Search: 48px tall pill, search icon, `/` key hint chip (hidden while typing), clear (×) button when non-empty. Debounce 100ms. `/` and Cmd/Ctrl+K focus it, Esc clears it.
- "Favorites N" pill in the header: **switches to the Favorites view** (same as the rail star) and shows a selected style while in that view. Clicking it again returns to Browse. N is the number of starred entries (tasks + commands). Below 1100px a separate panel icon button opens the drawer.
- Manager chips: one row, `overflow-x: auto`, hidden scrollbar, subtle fade at the edge, `scroll-snap`. Selected = solid light pill (dark theme inversion already used). Each chip has `aria-pressed`.
- "Ordered by typical speed ⓘ" is a static label with an info button (not a fake sort button). The info button opens the disclaimer popover from `PRD.md`.
- The sliders-icon button and its popover are removed.

## 3.3 Task card (Cards view)

The variant row is a **vertical stack**, never a single horizontal line.

```
┌───────────────────────────────────────────────┐
│ [⬇ Install & Setup]            [Unverified]  ☆ │  category pill · small status pill · task star
│ Install all dependencies                       │  18px / 600
│ Install everything listed in package.json…     │  14px, max 2 lines
│                                                │
│ ┌───────────────────────────────────────────┐ │
│ │ [BU] Bun   ⚡ Fastest          ●●●●    ☆  │ │  header: monogram, full name, pill | speed meter, star
│ │ ┌───────────────────────────────┐ ┌──────┐│ │
│ │ │ bun install --frozen-lockfile │ │ Copy ││ │  code block (flex-1, min-w-0) + Copy (flex-none)
│ │ └───────────────────────────────┘ └──────┘│ │
│ │ `bun ci` is a shortcut for the same thing. │ │  note: 14px, full width
│ │ [v1.2+]  [⚠ Older versions wrote bun.lockb]│ │  badges row (only if present)
│ └───────────────────────────────────────────┘ │
│ ┌ [PN] pnpm                       ●●●○    ☆ ┐ │  next variant, same structure
└───────────────────────────────────────────────┘
```

- Card: `--card` background, 1px `--line` border, 24px radius, 20px padding. Variant rows: 16px radius, `--panel` background, 12px to 16px padding, 8px gap between rows.
- Command block: `--bg` (darker than the row) with a 1px `--line` border, 12px radius, 10px 12px padding, Share Tech Mono 16px, `--ink`, `white-space: pre-wrap`, `overflow-wrap: break-word` (break at spaces first, mid-word only as a last resort), `min-width: 0`.
- Copy button: pill, 40px tall, `flex: none`, vertically centered with the block. First (fastest) row: solid light pill. Others: outline. Click shows a check icon and "Copied" for 1.5s and announces via an `aria-live="polite"` region. Copies exactly `variant.command`.
- Header of each variant: monogram (32px rounded square) **plus the full manager name** (from `managers.json`), then the "Fastest" pill on the first row only. On the right: speed meter, then the star.
- Speed meter: four small dots in a **horizontal** row, `role="img"` with an accessible label ("Typical speed: fastest" / "fast" / "moderate" / "slower"). Mapping from the effective `speedRank`: rank ≤ 1 gives 4 filled, 2 gives 3, 3 gives 2, 4 or more gives 1. Remove the vertical dots entirely.
- Fastest row highlight: 1px olive border (`--accent` at about 40% opacity) and a very light `--accent-soft` tint. No thick left bar.
- Caveat: show the caveat text in the pill itself (warning icon + text, wrapping to its own line if long), not just the word "Caveat". Colors from `--warn` / `--warn-soft`.
- `minVersion`: neutral pill such as `v1.2+`.
- Delete the per-card line "Variants ordered by typical speed" (the info popover in the filter bar covers it).
- "Unverified" status pill: small, dashed border, `--ink-2` text on `--panel` (readable, not loud). Never shown for user snippets; user snippets show a "Yours" pill instead.
- Cards in the same grid row are top-aligned and may differ in height. Their internal structure (header, title, description, first variant) must start at the same y offsets: give the title block a consistent min-height of 1 line and let long titles wrap without pushing the rows into a different pattern.

## 3.4 List view (must work)

One full-width row per task, collapsed by default:

```
▸ Install all dependencies   Install everything listed in…     bun install     [Copy] ☆
```

- Left: chevron button (`aria-expanded`), title (600), one-line description (ellipsis).
- Right: the first variant after filters and sorting, shown as a mono command (single line, ellipsis) with its Copy button, and the task star.
- Click the chevron or the row (not the Copy/star buttons) to expand. Expanded shows all (filtered) variants with the **same variant row component** as the cards.
- Keyboard: Enter/Space toggles, arrow Up/Down moves between rows.
- Rows use `data-testid="task-row"`; cards use `data-testid="task-card"`.
- The Cards | List control is a `radiogroup` of two buttons, persisted in storage under `view` (key name of your choice, documented in the storage hook).

## 3.5 Rail and views

Rail, top to bottom: logo mark, **Browse** (compass), **Favorites** (star), **My commands** (square-terminal). **Remove the Settings gear and the three theme buttons.** No settings page, route or component may remain.

- The logo button goes to Browse and clears search, manager filters and category.
- The active item has `aria-current="page"`, solid light circle, dark icon. Every button has an aria-label and a tooltip.
- View state: `browse | favorites | mine`, synced with the URL hash (`#/browse`, `#/favorites`, `#/mine`) so reload and the back button work. Default `browse`.
  - **Browse:** all tasks plus user snippets (snippets show the "Yours" pill).
  - **Favorites:** only starred tasks (all their variants) and starred individual commands (rendered as a card holding just that variant). Empty state: "Nothing starred yet. Tap the star on any task or command."
  - **My commands:** only user snippets, each with Edit and Delete. Empty state with a button that expands the Add command card and focuses its first field.
- Search, manager chips, category sidebar and "Verified only" apply inside every view.
- Category sidebar: real categories only, with counts for the current view. Remove the "My commands" pseudo-category from the sidebar (the rail covers it) and rename "All tasks" to "All". Long names truncate with an ellipsis and a `title` tooltip.
- Remove the separate "Starred tasks" section from Browse.

## 3.6 Right panel (288px, or drawer)

Two cards stacked vertically, 16px gap, the panel scrolls internally.

**Card 1: Favorites** (star icon, "Favorites", count badge)
- Lists starred entries as compact rows: a muted task title (13px), the command in mono (wrapping), a Copy button and an unstar button. For a starred task, show its first variant after filters.
- Summary line "2 tasks · 1 command" when there are entries.
- The empty-state text appears **only** when there are zero entries.
- Internal scroll when long (`min-h-0`, `overflow-y: auto`, max height about 45% of the panel).

**Card 2: Add command** (directly below Favorites in the DOM and on screen)
- Collapsed: one line of help text ("Save your own commands. Stored on this device only.") and a solid pill button "+ Add command".
- Expanded (inline, no popover): Title (required), Command (required, mono textarea, 3 rows), Note (optional), Tags (optional, comma separated). Buttons: Save (solid), Cancel (ghost). Inline validation messages under the fields. Save adds the snippet, shows a toast "Command added", resets and collapses.
- Edit mode (from a snippet's Edit button): same form, prefilled, heading "Edit command", buttons Update / Cancel / Delete (Delete asks for confirmation).
- A "Backup" row at the bottom of the card: Export and Import buttons (outline pills, 40px) plus one line "Includes favorites and your commands." Import is validated with Zod and never overwrites without confirmation.

In the drawer layouts these two cards render in the same order.

## 3.7 Popovers, drawers, toasts

Build one small `Popover` primitive (and reuse it for the info popover and any menus):

- Anchored to its trigger, flips or clamps to stay inside the viewport, never covers the filter chips or the search input.
- **Only one popover open at a time** (context holding the open id). Opening one closes the other.
- Closes on outside click and on Esc; focus returns to the trigger; `aria-expanded` and `aria-controls` on the trigger.
- Z-index scale in tokens: content 0, sticky header 10, popover 30, drawer 40, toast 50.
- Drawers close on Esc, on scrim click and on the close button, and restore focus.
- Toast: bottom-center pill, auto-dismiss after 3s, `role="status"`.

## 3.8 Dark theme only

- Delete the light token set, the `prefers-color-scheme` logic, any `data-theme` attribute handling, theme state, the theme storage key and all theme UI. Remove Tailwind `dark:` variants (everything is dark by default).
- Set `color-scheme: dark` on `:root` and `<meta name="color-scheme" content="dark">`, plus a dark `<meta name="theme-color">` and PWA manifest `theme_color` / `background_color`. This also makes scrollbars, the checkbox and form controls dark.
- Old stored preferences must not crash the app: ignore unknown keys (including an old `theme` or `hideUnverified`).

## 3.9 Readability rules

- Text colors: `--ink` for primary text and commands, `--ink-2` for secondary text. `--ink-3` is decorative only (never text, never counts, never placeholders). If a pair fails the contrast check below, lighten the text token; do not darken the surface.
- Minimum sizes: body 14px, secondary 13px, nothing smaller than 12px (badges only). Commands 16px Share Tech Mono, `letter-spacing: 0.01em`, color `--ink`, on the darker code-block surface.
- Placeholders and counts use `--ink-2`. Muted counts next to labels must still pass 4.5:1.
- One consistent radius and border scheme: all panels, cards, popovers and inputs have a 1px `--line` border.
- Add `scripts/check-contrast.ts` (run with tsx, wire it to `pnpm check:contrast`): compute WCAG contrast for every text-on-surface pair used in the app (list them in the script) and fail if body or secondary text is below 4.5:1 or icons/borders that carry meaning are below 3:1. Print the table in the output.
- Replace the native checkbox with a switch component (`role="switch"`, `aria-checked`, 44px touch target, visible focus ring).
- Focus ring everywhere: 2px light ring with 2px offset, visible on dark surfaces.

# 4. State and logic

Create one pure, typed, well-tested module `src/lib/selectTasks.ts` and make the UI render only from its output. All counts come from the same function, so they cannot disagree.

```ts
type Filters = {
  view: 'browse' | 'favorites' | 'mine';
  query: string;
  managers: string[];        // selected manager ids, [] = all
  category: string | null;   // null = all
  verifiedOnly: boolean;
};

type Result = {
  tasks: TaskView[];         // tasks after ALL filters, variants already filtered + sorted
  total: number;             // tasks.length
  managerCounts: Record<string, number>; // computed with every filter EXCEPT managers
  allManagersCount: number;  // tasks matching every filter except managers
  categoryCounts: Record<string, number>; // computed with every filter EXCEPT category
  allCategoriesCount: number;
};
```

Rules:

1. **Pipeline:** scope by view (browse = tasks + snippets, favorites = starred only, mine = snippets only), then verifiedOnly, then category, then search (MiniSearch via the existing `search()`), then managers. Manager filtering keeps only tasks that have at least one selected-manager variant and **removes the other variants** from each task.
2. **Counts:** the "All" chip shows `allManagersCount`; a manager chip shows `managerCounts[id]`; the sidebar "All" shows `allCategoriesCount`; each category shows `categoryCounts[id]`. With no filters active, the chip "All", the sidebar "All" and "N results" must be the same number.
3. **Multi-select managers (OR):** clicking a chip toggles it; "All" clears the selection; if nothing is selected, "All" is the selected chip. Selecting every manager equals "All".
4. **Verified only:** default **off**. On = built-in tasks with `verified === true`. User snippets are always included (they are the user's own). **All 67 seed tasks currently have `verified: false`, so turning it on shows no built-in tasks.** In that case show a specific empty state: "No verified commands yet. Built-in commands are still being verified." with a "Show all commands" button. The switch label shows its effect: "Verified only".
5. **Sorting:** variants sorted by `sortVariants()` (preferred managers first if set, then `variant.speedRank ?? manager.speedRank`). Task order: relevance when a query exists, otherwise category order then data order.
6. **Favorites model:** two kinds of entries, `task:<taskId>` and `cmd:<taskId>:<managerId>`, stored through the existing storage hook (try/catch around localStorage). Entries whose task or variant no longer exists are ignored silently. A task star and a command star are independent. The header pill count is the number of valid entries.
7. **Persisted:** view mode (cards/list), verifiedOnly, favorites, snippets. **Not persisted:** search text, selected managers, category (they reset each session). A "Clear filters" text button appears next to the result count whenever query, managers, category or verifiedOnly is active, and resets all four.
8. **Empty states:** (a) no search matches: "No matching commands" with the hint "Try a task like frozen lockfile or clear cache" and a "Clear filters" button; (b) verified-only, see rule 4; (c) empty Favorites and empty My commands, see 3.5.
9. Hash routing: a tiny `useHashView()` hook; invalid hashes fall back to `#/browse`.

# 5. Control inventory (every control must work)

| Control | Expected behavior | Test id |
| --- | --- | --- |
| Logo (rail) | Go to Browse, clear search, managers, category | `rail-logo` |
| Rail: Browse / Favorites / My commands | Switch view, update hash, set `aria-current` | `rail-browse`, `rail-favorites`, `rail-mine` |
| Rail: Settings, theme buttons | **Must not exist** | none |
| Category row | Filter by category, update counts, selected style | `category-<id>`, `category-all` |
| Search input | Debounced filter, `/` and Cmd/Ctrl+K focus, Esc and × clear | `search-input`, `search-clear` |
| Header Favorites pill | Toggle Favorites view, show N | `favorites-pill` |
| Panel icon (under 1100px) | Open or close the right drawer | `panel-toggle` |
| Manager chip | Toggle that manager, filter variants and tasks, counts update | `chip-<id>`, `chip-all` |
| Verified only switch | Filter by `verified`, special empty state | `verified-switch` |
| Clear filters | Reset query, managers, category, verifiedOnly | `clear-filters` |
| Info (ⓘ) | Open or close the disclaimer popover, one popover at a time | `speed-info` |
| Cards / List | Switch rendering, persist | `view-cards`, `view-list` |
| Task star | Toggle `task:<id>`, update pill, panel and Favorites view | `star-task-<id>` |
| Variant star | Toggle `cmd:<id>:<manager>` | `star-cmd-<id>-<manager>` |
| Copy (card, list row, favorites row) | Copy the exact command, "Copied" state, live region | `copy-<id>-<manager>` |
| List row chevron | Expand or collapse | `row-toggle-<id>` |
| Add command (button) | Expand the form in the right panel | `add-open` |
| Add command form | Validate, save, toast, appears in My commands and search | `add-save`, `add-cancel` |
| Snippet Edit / Delete | Prefill form / confirm and remove | `snippet-edit-<id>`, `snippet-delete-<id>` |
| Export / Import | Download JSON / validated import with confirmation | `export`, `import` |
| Favorites panel row: Copy, unstar | Copy command, remove entry | `fav-copy-*`, `fav-remove-*` |

# 6. Phases (one session each, commit after each)

**Phase 0: Reproduce and diagnose (no behavior changes).** Run `pnpm dev`, inspect the components behind P1 to P12, and write the root cause of each problem (file and line) in your summary. For P3 to P5 find out exactly why nothing happens (unwired handler, state not passed to the selector, or an overlay). Add the missing test infrastructure if needed. Commit: `test: reproduce UI bugs`.

**Phase 1: State and logic.** Implement `selectTasks.ts`, `useHashView`, the favorites model and the persistence rules (Section 4), plus unit tests (Section 7). Rewire the existing UI to read from it so chips, verified-only, category, view and search all work even before the restyle. Commit: `fix: single selector for filters, counts and views`.

**Phase 2: Layout and cards.** Sections 3.1, 3.2, 3.3 and 3.4: new shell and breakpoints, sticky header and filter bar, the vertical variant row, list view, grid rules. Commit: `fix: responsive layout, card anatomy and list view`.

**Phase 3: Rail, views and right panel.** Sections 3.5 to 3.7: working rail, remove Settings, Favorites view, My commands view, right panel with Favorites above Add command, the Popover primitive, drawers, toasts. Commit: `feat: rail views, favorites panel and add-command card`.

**Phase 4: Dark only and readability.** Sections 3.8 and 3.9: remove the light theme, finalize tokens, the switch component, the contrast script. Commit: `style: dark theme only and readability pass`.

**Phase 5: QA and docs.** Run the full checklist in Section 8, fix what fails, update docs (Section 9). Commit: `chore: QA fixes and docs`.

# 7. Tests (Vitest + React Testing Library)

Unit tests for `selectTasks` with a small fixture (5 tasks: 2 verified, 3 not; mixed managers; 1 snippet):

1. No filters: `total` equals `allManagersCount` equals `allCategoriesCount`.
2. `managers: ['npm']` returns only tasks with an npm variant and each returned task has only the npm variant; `['npm','pnpm']` returns the union; `[]` returns all.
3. Manager chip counts ignore the manager filter itself; category counts ignore the category filter itself.
4. Search + category + managers + verifiedOnly compose correctly.
5. `verifiedOnly: true` returns only the 2 verified tasks plus the snippet; with the real seed data it returns 0 built-in tasks.
6. Views: favorites returns only starred tasks and starred single commands; mine returns only snippets.
7. Stale favorite ids are ignored.

Component tests:

8. Clicking each manager chip changes the rendered variants and counts; "All" restores them.
9. Verified-only switch hides **tasks** (not just the pill); default is off; the special empty state appears with the real data.
10. Cards to List replaces `task-card` elements with `task-row` elements; expanding a row shows the variants; the choice persists across remount.
11. Rail buttons switch views and update `location.hash`; there is **no** Settings button and **no** theme button; `document.documentElement` has `color-scheme: dark` and no `data-theme`.
12. Favorites panel lists starred entries with working Copy and unstar buttons; the empty text appears only with zero entries; in the DOM, the Add command card comes after the Favorites card (`compareDocumentPosition`).
13. Add command: validation errors, save, appears in My commands and in search, edit, delete with confirmation, export then import round trip, invalid import rejected.
14. Only one popover can be open; Esc and outside click close it; focus returns to the trigger.
15. Copy writes exactly the command string to the clipboard (mock `navigator.clipboard`) and shows "Copied".
16. Old stored prefs containing `theme` or `hideUnverified` do not crash the app.

# 8. Acceptance checklist (manual, describe what you checked)

Open the app at 1920, 1440, 1190, 1100, 900 and 390px wide. At each width:

- No horizontal page scrollbar; only the main column scrolls.
- No command shorter than 40 characters wraps inside a word; notes never wrap one word per line; no card is narrower than 360px (1 column when there is not room).
- Header, search and filter rows stay visible while scrolling; the info popover never covers the chips.
- Every row in the Section 5 table works by mouse and keyboard.
- "All" chip, sidebar "All" and "N results" show the same number with no filters.
- Selecting `npm` then `pnpm` then `All` behaves as in Section 4, rule 3, and the Clear filters button appears and works.
- Verified only: off by default; on shows the specific empty state with the seed data; off restores everything.
- No light-theme remnants anywhere (search the repo for `data-theme`, `prefers-color-scheme`, `light`, `Settings`).
- `pnpm check:contrast` passes; no text below 12px; no `--ink-3` used for text.
- The app still works with the network turned off after the first load (PWA unchanged).

# 9. Docs to update (small edits only)

- `PRD.md`: "Light and dark / theme (system, light, dark)" becomes "dark theme only"; "Hide unverified markers" becomes "Verified only filter (default off)"; Favorites view, My commands view and the Add command card below Favorites are listed under v1.
- `UI_PROMPT.md`: add one line at the top: "Superseded where FIX_PROMPT.md differs (dark only, layout, right panel)."
- `AGENTS.md`: add rule 10: "Dark theme only. Do not add theme switching." and rule 11: "All counts come from `selectTasks`; never compute counts in components."
- `README.md`: no change needed.

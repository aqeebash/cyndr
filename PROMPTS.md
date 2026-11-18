# PROMPTS.md — step-by-step prompts for opencode (Big Pickle)

Paste one step at a time. Wait for it to finish, run the app, check the result, commit, then move on. Small steps beat "build the whole thing".

Before step 1, put this whole folder in a new repo, run `git init`, and make a first commit.

---

## Step 1 — Scaffold

```
Read AGENTS.md and PRD.md first.

Scaffold the app in the repo root using Vite + React + TypeScript with pnpm. Do NOT delete or modify anything inside data/, AGENTS.md, PRD.md, PROMPTS.md.

Set up:
- Tailwind CSS
- ESLint + Prettier
- Vitest + React Testing Library
- package.json scripts: dev, build, preview, lint, typecheck, test, validate:data (placeholder for now)
- tsconfig with strict: true

Replace the default Vite demo with a minimal App that renders the text "Cyndr". Self-host fonts with @fontsource (Inter for UI, JetBrains Mono for commands). No CDN links anywhere.

Run lint, typecheck, test, and build. Fix any failures. Commit with "chore: scaffold app".
```

## Step 2 — Data layer and validation

```
Read AGENTS.md and PRD.md first.

Build the data layer:
1. src/data/types.ts: TypeScript types for Manager, Category, Task, Variant matching data/schema/task.schema.json.
2. src/data/schema.ts: Zod schemas for the same shapes.
3. src/data/index.ts: import data/managers.json, data/categories.json and every file in data/tasks/ (use Vite's import.meta.glob with eager: true). Export typed, validated arrays: managers, categories, tasks, plus helpers getManager(id), getTasksByCategory(id).
4. scripts/validate-data.ts (run with tsx): validate every file with the Zod schemas AND check: task ids unique, every task.category exists, every variant.manager exists in managers.json, every command is non-empty. Exit code 1 with a clear message on failure.
5. Wire "validate:data" in package.json and run it before "build".
6. Vitest tests covering the loader and the validation rules (including one failing-case test per rule).

Do not change any data files. Commit with "feat: data layer and validation".
```

## Step 3 — Search and ordering

```
Read AGENTS.md and PRD.md first.

Implement search in src/search/ as pure, typed functions:
1. buildIndex(tasks): a MiniSearch index over task title, description, tags, aliases, and all variant commands. Boost title and aliases. Enable fuzzy (0.2) and prefix matching.
2. search(query, options): returns tasks ranked by relevance. Options: managers filter (string[]), category filter. Empty query returns all tasks in category order.
3. sortVariants(variants, managers, preferredManagers): sort by (preferred manager first if set) then variant.speedRank ?? manager.speedRank ascending, stable for ties.

Tests (Vitest) that must pass, each should return the expected task id in the top 3:
- "frozen lockfile" -> install-frozen
- "ci install" -> install-frozen
- "clear cache" -> cache-clear
- "bunx" -> exec-run-once
- "uninstall" -> remove-dependency
- "workspace" -> any workspaces category task
Look up the real ids in data/tasks/. If a query fails, improve boosts/aliases handling in code, not by editing data.

Commit with "feat: search and speed ordering".
```

## Step 4 — UI shell

```
Read AGENTS.md and PRD.md first.

Build the main UI using the search and data modules (do not hardcode any commands):
- Layout: left sidebar with categories (name + task count), main area with a search bar on top and results below. Responsive: sidebar collapses to a drawer on narrow screens.
- Search bar: autofocus, "/" and Cmd/Ctrl+K focus it, Esc clears it, debounced ~100ms.
- TaskCard: title, description, then variant rows sorted with sortVariants. Each row: manager badge, command in monospace, copy button (with a brief "Copied" state), the note, minVersion/caveat badges, and a subtle "unverified" marker when task.verified is false.
- Manager filter chips above results (multi-select).
- A small "Ordered by typical speed" info popover containing the disclaimer text from PRD.md.
- Empty state when nothing matches.
- Dark theme only.

Keep components small, typed, and accessible (keyboard, focus rings, aria labels). Add component tests for TaskCard copy behavior and the search flow. Commit with "feat: main UI".
```

## Step 5 — Favorites and preferences

```
Read AGENTS.md and PRD.md first.

Add local-only persistence (localStorage, wrapped in try/catch, with a typed hook):
- Favorite a task or an individual command (star button). Favorites section shown when the search box is empty.
- Preferred managers: pin to top within each card.
- A real **Verified only** filter (default off) that hides built-in tasks while they are unverified; user commands are always included.

Include tests for the storage hook (including when localStorage throws). Commit with "feat: favorites and preferences".
```

## Step 6 — Custom commands, import / export

```
Read AGENTS.md and PRD.md first.

Add user snippets stored locally: create, edit, delete. Fields: title, command, note (optional), tags (optional). They appear in search results and in the "My commands" view, clearly marked as "Yours".

Add Export and Import for ALL user data (favorites, preferences, snippets) as a single JSON file with a version field. Validate imports with Zod and show a clear error for bad files. Never overwrite data without confirmation.

Tests for validation and merge behavior. Commit with "feat: custom commands and backup".
```

## Step 7 — PWA

```
Read AGENTS.md and PRD.md first.

Add vite-plugin-pwa:
- Precache all built assets so the app works fully offline after first load.
- Web app manifest: name, short_name, theme colors, icons (generate simple placeholder icons at 192, 512, and a maskable variant).
- registerType: "prompt". Show a small "New version available — Refresh" toast when an update is ready.
- Install button in the header that appears when the browser fires beforeinstallprompt.

Verify with `pnpm build && pnpm preview`, then DevTools > Application: manifest is valid, service worker active, and the app loads with the network set to Offline. Describe in your summary exactly how you verified. Commit with "feat: PWA support".
```

## Step 8 — Polish pass

```
Read AGENTS.md and PRD.md first.

Do a polish pass without adding features:
- Keyboard: arrow keys move between results, Enter copies the focused command, Tab order is sensible.
- Accessibility: run an a11y check (eslint-plugin-jsx-a11y plus manual review), fix issues.
- Performance: search stays instant with 1000+ tasks (add a quick benchmark test by duplicating tasks in memory).
- Visual: consistent spacing, readable monospace blocks, long commands wrap or scroll cleanly, good contrast in the dark theme.
- Add a small About dialog: version, data last-updated date, the speed disclaimer, and a "no warranty — verify before running" line.

Commit with "chore: polish".
```

## Step 9 — Tauri 2 desktop wrapper

```
Read AGENTS.md and PRD.md first.

Add Tauri 2 around the existing web app:
- Install @tauri-apps/cli, run `pnpm tauri init` with: dev URL http://localhost:5173, frontendDist ../dist, beforeDevCommand "pnpm dev", beforeBuildCommand "pnpm build".
- App identifier: com.example.cyndr (I will change it later). Window: 1000x700, min 700x500, title "Cyndr".
- Keep Tauri permissions minimal (no fs, shell, or http plugins). No network access needed.
- Make sure the PWA service worker does not break inside Tauri (disable SW registration when running under Tauri, since assets are already bundled).
- Add scripts: tauri:dev, tauri:build.
- Add a short "Desktop build" section to README.md listing prerequisites (Rust, Xcode command line tools on macOS, WebView2 on Windows).

Run `pnpm tauri:dev` and confirm the window works. Commit with "feat: tauri desktop wrapper".
```

## Step 10 — GitHub Actions release builds

```
Read AGENTS.md and PRD.md first.

Create .github/workflows/release.yml that builds installers with tauri-apps/tauri-action:
- Trigger: push of tags matching v*, plus manual dispatch.
- Matrix: macos-latest (build both aarch64-apple-darwin and x86_64-apple-darwin) and windows-latest.
- Steps: checkout, pnpm setup, Node, Rust toolchain (with the extra mac target), cache, pnpm install --frozen-lockfile, pnpm validate:data, pnpm test, then tauri-action creating a DRAFT GitHub release with the artifacts.
- No code-signing secrets for now (unsigned builds).

Also add .github/workflows/ci.yml running lint, typecheck, test, validate:data, and build on every PR. Document the release process (tag -> draft release -> publish) in README.md. Commit with "chore: CI and release workflows".
```

## Step 11 — Data verification pass (do this before sharing)

```
Read AGENTS.md first.

Work through data/tasks/ one category at a time. For each task, check every variant command against the manager's official documentation (npm, pnpm, Yarn Classic, Yarn Berry, Bun, Deno docs). For each task:
- If every variant is correct, set "verified": true.
- If a variant is wrong, outdated, or you cannot confirm it, fix it only if the docs clearly show the right command; otherwise remove that variant and list it in data/VERIFICATION.md under "Needs human review" with the reason.
- Record the doc URL you used per task in data/VERIFICATION.md.

Do one category per commit ("data: verify install", ...). Do not change code. Do not guess.
```

---

## Later (v2)

- **Command converter:** parse `npm install -D foo` / `yarn add -D foo` and output the equivalents using the existing data (start with install, add, remove, run, exec).
- **Project detection (desktop only):** folder picker, read `packageManager` / lockfile, pin that manager.
- **Global hotkey popup (desktop only):** small always-on-top quick search window.
- **More tools:** corepack, fnm/nvm/volta, turbo, nx, changesets.

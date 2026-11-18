# PRD — Cyndr

## Problem

Developers constantly look up "what is the pnpm/yarn/bun equivalent of this npm command?". The answers are scattered across docs and blog posts, often stale, and rarely side by side. Switching between projects that use different managers makes it worse.

## Product

A fast, searchable, offline reference. Search by **task** ("remove unused deps", "install from lockfile"), get the command for **every manager**, ordered by typical speed, each one copyable with a short note.

## Users

JavaScript/TypeScript developers who touch more than one package manager, or are migrating between them.

## v1 scope

### Search
- One search box, focused on launch. Shortcuts: `/` and `Cmd/Ctrl+K` focus it, `Esc` clears it.
- Fuzzy and prefix matching over: task title, description, tags, aliases, and command text.
- Examples that must return good results: `frozen lockfile`, `ci install`, `clear cache`, `run one workspace`, `bunx`, `dlx`, `uninstall`.
- Empty search shows all tasks, categories, and the user's snippets. Favorites stay available in the Favorites view and the right panel.

### Results
- Each result is a **task card**: title, one-line description, then one row per variant.
- Each variant row: manager badge, the command in monospace, a copy button, the note, and badges for `minVersion` / `caveat` when present.
- Variants are sorted by typical speed, fastest first (see "Speed ordering").
- A manager filter lets the user show only the managers they care about, and pin a preferred manager to the top.
- A **Verified only** filter (default off) hides all built-in tasks while their commands are unverified. User commands are always included.

### Browse
- Sidebar of categories with task counts. Selecting one lists its tasks.
- Cards (default) or a compact list view; the choice persists.

### Favorites and My commands
- **Favorites view:** starred tasks and starred individual commands, with empty states for each.
- **My commands view:** the user's own snippets, each with Edit and Delete.
- Favorite a task or a single command. Favorites persist locally.
- The right panel shows a Favorites card above an Add command card; both render in the same order in the drawer layout.

### Custom commands and backup
- User can add their own snippets (title, command, note, optional tags), stored locally.
- Export and import all user data as one JSON file from the Add command card.

### Appearance
- Dark theme only.

### Offline / install
- Fully functional offline after the first load (PWA, precached assets).
- Install prompt on supported browsers. "New version available — refresh" prompt on update.

### Desktop (after the web app is solid)
- Same code wrapped with Tauri 2. Installers for macOS (.dmg) and Windows (.exe/.msi), built by GitHub Actions. Unsigned for now.

## v2 ideas (not in v1)

- **Command converter:** paste `npm install -D foo`, get the pnpm/yarn/bun equivalents.
- **Project detection (desktop):** pick a folder, read its lockfile / `packageManager` field, show that manager first.
- Global hotkey quick-search popup (desktop).
- More tools: corepack, nvm/fnm/volta, turbo, nx, lerna, changesets.
- Version-specific data (per major version of each manager).

## Non-goals

- Executing commands. The app only displays and copies them.
- Network features, accounts, sync, telemetry.
- Benchmarking or claiming measured speeds.

## Speed ordering

Variants are ordered by **typical** speed: `variant.speedRank` if set, otherwise the manager's default `speedRank` from `data/managers.json` (lower is faster). The order is a rule of thumb, because real speed depends on cold vs warm cache, project size, network, and tool version.

UI text, shown near the sort control or in an info popover:

> Ordered by typical speed. Real performance varies with cache state, project size, and tool version.

## Data model

Defined in `data/schema/task.schema.json`.

- `managers.json`: `id`, `name`, `kind` (`package-manager` | `runtime` | `version-manager`), `runner` (the one-off runner command, if any), `speedRank`, `website`.
- `categories.json`: `id`, `name`, `description`, `icon` (a lucide icon name), `order`.
- `tasks/<category>.json`: array of tasks:
  - `id`, `category`, `title`, `description`, `tags[]`, `aliases[]`, `verified` (boolean)
  - `variants[]`: `manager`, `command`, `note?`, `minVersion?`, `caveat?`, `speedRank?`

## Quality bar

Wrong commands are the fastest way to lose trust, so correctness beats coverage:

- Every task has `verified: false` until checked against the manager's official docs (see the last step in `PROMPTS.md`).
- The UI shows a subtle "Unverified" marker for unverified entries until the data pass is done. The Verified only filter hides those built-in tasks without hiding user commands.
- `pnpm validate:data` must pass before any build.

## Success criteria for v1

- Search returns the right task in the top 3 for the example queries above.
- First meaningful paint under 1 second on a normal laptop; search feels instant.
- Works with the network turned off after first load.
- Installable as a PWA; builds as a Tauri app on macOS and Windows.

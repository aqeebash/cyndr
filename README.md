# Cyndr

An offline-first, searchable reference for JavaScript package manager commands. Search by task, see the equivalent command for npm, pnpm, Yarn, Bun and Deno side by side (ordered by typical speed), and copy it with one click.

> Status: planning kit. This folder contains the product spec, agent rules, step-by-step prompts, and the seed data. The app itself is built by following `PROMPTS.md`.

## What is in here

| File | Purpose |
| --- | --- |
| `AGENTS.md` | Rules and stack the coding agent must follow (read every session) |
| `PRD.md` | What the app does, v1 scope, data model, quality bar |
| `PROMPTS.md` | Numbered prompts to paste into opencode, one step at a time |
| `data/managers.json` | The tools covered, with default typical-speed ranks |
| `data/categories.json` | Task categories shown in the sidebar |
| `data/tasks/*.json` | The command data: one file per category |
| `data/schema/task.schema.json` | JSON Schema for the task files (also gives editor autocomplete) |

## How to start

1. Create a new folder for the project, copy these files into it, run `git init`, commit.
2. Open it in VS Code and start opencode.
3. Follow `PROMPTS.md` from Step 1. Run the app and commit after each step.
4. Do Step 11 (data verification) before sharing the app with anyone.

## Important: the data is a draft

The seed data was written from general knowledge and has **not** been checked against live documentation. Every task is marked `"verified": false`. Treat Step 11 as required, not optional. Commands change between versions (especially Yarn Classic vs Yarn 2+), so wrong flags are the main risk to this product.

## Distribution plan

1. PWA (installable from the browser, works offline after first load).
2. Tauri 2 desktop installers (.dmg / .exe) built by GitHub Actions. Unsigned at first, so users click through the first-launch warning on macOS ("Open Anyway") and Windows (SmartScreen: "More info" then "Run anyway").

## Release builds

Push a tag matching `v*` (or trigger **Release** manually in the Actions tab) to build macOS (Apple Silicon and Intel) and Windows installers. The workflow creates a **draft** GitHub release containing the `.dmg` and `.exe` / `.msi` files; review it, then publish when ready. Each build is also uploaded as a workflow artifact.

## Desktop build

The desktop app is the same Vite build wrapped in Tauri 2 (`src-tauri/`).

Prerequisites:

- **Rust** (stable toolchain).
- **macOS:** Xcode command line tools (`xcode-select --install`).
- **Windows:** [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).

Commands:

- `pnpm tauri:dev` — launch the desktop window against the Vite dev server.
- `pnpm tauri:build` — create installers in `src-tauri/target/release/bundle/`.

The identifier is `com.example.cyndr` in `src-tauri/tauri.conf.json` (a placeholder to change before release). Tauri enables no fs, shell, or HTTP plugins, and the PWA service worker is disabled inside the desktop webview because all assets are bundled locally.

## License

Pick one before publishing (MIT is a common choice). Add a "provided as is, no warranty" notice since users paste these commands into terminals.

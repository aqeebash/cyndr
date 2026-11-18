# AGENTS.md — rules for the coding agent

Read this file and `PRD.md` at the start of every session. If a request conflicts with this file, say so before acting.

## Project

**Cyndr**: an offline-first reference app for JavaScript package manager commands. The user searches for a task ("install from lockfile", "clear cache") and sees the equivalent command for every manager (npm, pnpm, Yarn, Bun, Deno, and runners like npx/dlx/bunx), ordered by typical speed, each with a copy button and a short note.

It ships as an installable PWA first, then as a Tauri 2 desktop app (.dmg / .exe) built from the same code.

## Stack (fixed — do not swap frameworks)

| Concern | Choice |
| --- | --- |
| Build tool | Vite (latest stable) |
| UI | React + TypeScript (`strict: true`) |
| Styling | Tailwind CSS |
| Search | MiniSearch (client-side, fuzzy, prefix) |
| Data validation | Zod (build-time script + tests) |
| Tests | Vitest + React Testing Library |
| PWA | vite-plugin-pwa |
| Desktop | Tauri 2 (added after the web app works) |
| Fonts | `@fontsource/*` packages only (self-hosted) |
| Icons | `lucide-react` |
| Package manager for this repo | pnpm |

Adding any dependency not in this table: ask first and explain why.

## Folder layout

```
data/                  # ALL command content lives here, never in components
  managers.json
  categories.json
  tasks/*.json         # one file per category
  schema/task.schema.json
src/
  data/                # loader + types + zod schema
  search/              # index builder, search(), ranking helpers
  components/
  hooks/
  lib/
  App.tsx
scripts/
  validate-data.ts
src-tauri/             # added in the desktop step
```

## Hard rules

1. **Never invent commands or flags.** Command content only changes when the user asks, and only from information the user provides or you can cite from official docs. If unsure about a variant, leave it out rather than guess. New or changed entries start with `"verified": false`.
2. **Data is separate from code.** Components must never contain hardcoded commands. Everything comes from `data/` through the loader.
3. **Offline-first.** No runtime network requests, no CDN links, no remote fonts, no analytics, no telemetry. Data is bundled at build time (JSON imports).
4. **Speed ordering is "typical", not measured.** Sort variants by `variant.speedRank ?? manager.speedRank` ascending (lower = typically faster). Always show a small "typical speed" label and the disclaimer from `PRD.md`. Never present it as a benchmark result.
5. **Respect versions.** Yarn Classic (`yarn1`) and modern Yarn (`yarn`, v2+) are different managers. Show `minVersion` and `caveat` when present.
6. **TypeScript strict, no `any`.** Prefer small, typed, pure functions for search and sorting so they are easy to test.
7. **Accessibility.** Everything keyboard-reachable, visible focus rings, `aria-label`s on icon buttons, sufficient contrast in the dark theme.
8. **Copy behavior.** Use `navigator.clipboard.writeText` with a textarea fallback. Copy exactly the `command` string, nothing extra.
9. **No scope creep.** Do only what the current step asks. Do not refactor unrelated files.
10. **Dark theme only.** Do not add theme switching.
11. **All counts come from `selectTasks`; never compute counts in components.**

## Working agreement

- Work in small steps. After each step: run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm validate:data`, and `pnpm check:contrast` (once they exist). Fix failures before reporting done.
- Commit after each step with a conventional message (`feat:`, `fix:`, `chore:`, `data:`).
- At the end of each step, summarize in 3–5 lines: what changed, what to check, what is next.
- If the plan in `PROMPTS.md` and the code disagree, stop and ask.

## Data entry conventions

- `command` is a single copy-pasteable shell line (use `&&` for two-step commands). Placeholders: `<pkg>`, `<name>`, `<version>`, `<path>`, `<script>`.
- `note` explains what is different about this variant. One short sentence, plain language.
- Task `description` says what the task does, in one sentence.
- Keep ids kebab-case and unique. Variants only reference manager ids that exist in `managers.json`.

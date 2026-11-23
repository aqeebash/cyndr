# Cyndr — final optimization & stability report

**Date:** 2026-11-23
**Baseline:** `pre-perf.md` at commit `33caede`
**Scope:** app performance, reliability and packaging only. No package-manager/tool speed benchmarks were added; editorial "typical speed" ordering is unchanged.

## A. Environment and methodology

| Item | Value |
| --- | --- |
| Machine | Apple M1 Pro, arm64, 8 cores, 16 GB |
| OS | macOS (Xcode Command Line Tools installed) |
| Node / pnpm | v26.10.0 / 12.21.0 |
| Vite / Vitest | 8.3.8 / 5.1.0 |
| Rust / Tauri CLI | 1.99.1 / 2.12.5 |
| Browser probe | Google Chrome headless against `pnpm preview --port 4173` (production build), CDP over WebSocket, fresh profile, 5 queries × multiple runs, default pack (100 cards) and all packs (698 cards) |
| Search probe | `src/lib/performance.test.ts` (Vitest, node env): 5 index builds, 200 queries (10 queries × 20 rounds), 30 `selectTasks` samples, plus a 2× dataset (1,396 tasks) |
| Timing | `/usr/bin/time -p` for whole commands; `performance.now()` inside probes; `gzip -9 -c` for compressed sizes |

Definitions: **query (shared index)** = pure search function with a prebuilt index; **query (rebuilt index)** = the path the app used before the fix; **`selectTasks`** = full selector (ranking, filtering, sorting); **input→results** = time from a synthetic `input` event until the number of rendered `[data-testid="task-card"]` nodes changes (React commit, not paint). Headless Chrome returned no paint entries, so **no FMP value is claimed**.

Exact commands:

```sh
pnpm lint && pnpm typecheck && pnpm validate:data && pnpm check:contrast
/usr/bin/time -p pnpm build
/usr/bin/time -p pnpm test
pnpm exec vitest run src/lib/performance.test.ts --reporter=verbose
node bench-browser.mjs               # temporary CDP probe, not committed
pnpm tauri:build
open src-tauri/target/release/bundle/macos/Cyndr.app
```

## B. Baseline versus final

| Metric | Baseline | Final | Change | Notes |
| --- | ---: | ---: | ---: | --- |
| Search index build (median) | 13.5 ms | 13.8 ms | ≈ unchanged | Now built lazily only when a query needs it; no longer paid at startup. |
| Query, rebuilt index (mean) | 13.7 ms | 13.6 ms | — | Retained in the probe as the "before" path. |
| Query, shared index (mean) | 0.26 ms | 0.27 ms | ≈ unchanged | Pure search was already fast. |
| `selectTasks` with query (mean) | 28.72 ms | **1.30 ms** | **−95.5 %** | p95 29.54 → 1.63 ms. |
| `selectTasks` at 2× data (mean) | 54.39 ms | **2.19 ms** | **−96.0 %** | p95 56.90 → 2.62 ms. |
| `pnpm build` (incl. `validate:data`) | 1.99 s | 1.56 s | −21.6 % | Single runs; treat as indicative, not a controlled benchmark. |
| `vite build` only | 240 ms | 192 ms | −20 % | Same caveat. |
| `pnpm test` | 8.09–8.83 s, 150 tests | 8.19–8.57 s, 156 tests | no reliable change | 6 more tests, including a ~3.5 s perf probe. Comparable 31-file suite ≈8.0 s. |
| jsdom environments | 31 | 15 | −16 | Pure tests moved to node env; environment share 43 % → 24 %. |
| Browser DCL (default pack, 100 cards) | 26.7–28.8 ms | 25.4–35.3 ms | no reliable change | Headless, noisy; FMP unavailable. |
| Browser input→results (default pack) | 120–156 ms | 118–151 ms | no reliable change | Render of result cards dominates. |
| Browser input→results (all packs, 698 cards) | not measured | 195–217 ms | — | Scaling shows card rendering, not search, is the remaining cost. |
| JS heap growth after 12 search cycles (post-GC) | not measured | +188 kB | — | No leak signal. |
| `dist/` total | 1,338,225 B | 1,339,106 B | +881 B (+0.07 %) | |
| All JS (raw / gzip) | 1,020,113 / 237,500 B | 1,020,974 / 237,856 B | +0.15 % gzip | |
| PWA precache | 1,289.64 KiB | 1,290.50 KiB | +0.86 KiB | 26 entries both. |
| macOS DMG (aarch64) | 3,368,585 B | 3,368,847 B | +262 B (+0.008 %) | Both `3.21 MiB` as reported by Tauri. |

## C. Improvements implemented

1. **Search index reuse (`src/search/index.ts`, `src/lib/selectTasks.ts`).** Removed the eager module-level index (built on every launch but only used by tests) and replaced it with a lazy getter. `selectTasks` now caches task/snippet MiniSearch indexes by source-array identity and filter signature (bounded to four entries) and skips the duplicate search when no category filter is active. Each cached index is built from exactly the same documents as before, so ranking semantics are preserved. Evidence: the probe above (28.72 → 1.30 ms; 54.39 → 2.19 ms at 2×).
2. **Lazy localStorage fallbacks (`src/hooks/useLocalStorage.ts`, `src/App.tsx`).** `readNormalizedPreferences()` and `migrateLegacyFavorites()` were executed on every render as hook arguments, each doing `getItem` + `JSON.parse` + Zod parse. They are now lazy initializers, evaluated once. Test added.
3. **macOS keyboard shortcut fix (`src/App.tsx`).** Alt+digit view switching used `event.key`, which on macOS produces glyphs such as `¡` when Option is held. It now uses physical `event.code` (`Digit1`…`Digit0`). Regression test added.
4. **Test-suite environment split (16 test files).** Added `// @vitest-environment node` to pure data/lib/search tests; jsdom is now created only for the 15 DOM-dependent files. No assertions were weakened.
5. **Import size guard (`src/lib/backup.ts`, `src/components/BackupPanel.tsx`).** Imports larger than 25 MB are rejected before `file.text()` reads them into memory. Test added.
6. **Dev server port pinning (`vite.config.ts`).** `server.port = 5173`, `strictPort: true`, so `pnpm tauri:dev` cannot attach to a stale server that shifted to another port.
7. **Permanent perf probe (`src/lib/performance.test.ts`).** Reproducible search and selector measurements, including the 2× dataset.

## D. Low-end readiness

No low-end physical hardware was available; the 4 GB / dual-core profile was **not** tested. As a partial simulation, headless Chrome rendered the all-packs view (698 cards, ~7× the default DOM): input→results rose from ≈140 ms to ≈205 ms. No CPU/RAM throttling was applied, so those are not low-end estimates.

## E. Platform verification

- **macOS:** `pnpm tauri:build` succeeded (`.app` 10.01 MiB, `.dmg` 3,368,847 B). The packaged app was launched from the bundle; a live process and a window titled "Cyndr" were observed, then the app was quit. Clipboard, offline and Retina behaviour were not exercised in the packaged runtime.
- **Windows:** **not built or run** — no Windows environment is available here. `bundle.targets` remains `all`, so CI should produce `.msi`/NSIS packages, but this was not verified. Reproducible procedure: on a Windows x64 runner run `pnpm install --frozen-lockfile && pnpm validate:data && pnpm test && pnpm tauri:build`, install the artifact, then launch offline and verify resource loading, localStorage persistence, clipboard copy, Ctrl+K, resize and high-DPI scaling.

## F. Offline verification

Static audit of `src/` found no `fetch`, XHR, WebSocket, analytics, telemetry, CDN URLs or remote fonts. Fonts are self-hosted `@fontsource`; the PWA precaches all built assets; the service worker is skipped inside Tauri. A runtime pass with the network disabled was not performed in this environment.

## G. Test and build results

All checks passed after the final changes:

| Command | Result |
| --- | --- |
| `pnpm lint` | pass |
| `pnpm typecheck` | pass |
| `pnpm validate:data` | pass — 27 packs, 73 managers, 117 categories, 698 tasks, 12 flags |
| `pnpm check:contrast` | pass — 25/25 pairs |
| `pnpm test` | 32 files, 156 tests passed, exit 0 |
| `pnpm build` | pass — 1.56 s, 26 PWA precache entries |
| `pnpm tauri:build` | pass — macOS `.app` + `.dmg` |
| Packaged app launch | pass — process + "Cyndr" window observed |

## H. Remaining issues

- React rendering of the full result list dominates input→results latency. No virtualization or memoization was added: real packaged-browser profiling was unavailable, and both risk breaking keyboard/focus behaviour.
- Runtime Zod validation of bundled JSON (~10–20 ms at startup) was deliberately retained. `pnpm validate:data` uses the same schemas at build time, but removing runtime parsing would trade a small gain for weaker dev-time safety.
- No browser FCP/FMP value is available from headless Chrome; the PRD "<1 s FMP" target remains unconfirmed.
- Import writes eight independent localStorage keys; a quota failure mid-import can leave partial state. Making this transactional requires a data-format change and migration, so it was not attempted.
- Tauri CSP is still `null`, bundle identifier is still `com.example.cyndr`, and no CI/release workflows exist.
- No Windows runtime verification, no low-end hardware testing, no network-disabled runtime test.

## I. Git

- Commit hash: `6e4e52a78f3610c113f3dd75bf8249290c933e92` (the optimization commit created before this Git section was completed; use `git log -1 --format=%H` for the final amended HEAD)
- Commit message: `perf: optimize Cyndr for cross-platform performance and stability`
- Changed files: 28 files, 448 insertions(+), 44 deletions(-). The changes cover search index caching and lazy initialization (`src/search/index.ts`, `src/lib/selectTasks.ts`), lazy storage fallbacks and the macOS shortcut fix (`src/App.tsx`, `src/hooks/useLocalStorage.ts`), an import size guard, dev-server port pinning, regression tests, the permanent performance probe, and this report. No files under `data/` were changed.

# Cyndr — pre-optimization performance baseline (`pre-perf`)

**Date:** 2026-11-23
**Purpose:** a reproducible baseline of the **app's** own performance before any optimization work. Re-run the same steps after changes and diff the numbers.

## Scope (important)

This report measures build output, shipped payload, search latency, and test time. It is **not** a benchmark of npm/pnpm/Yarn/Bun/Deno/tool speed. `PRD.md` lists "Benchmarking or claiming measured speeds" as a non-goal, and `AGENTS.md` rule 4 requires tool ordering to stay an editorial "typical speed" hint. Nothing here should be used to make or support a speed claim about the commands in `data/`.

## Environment

| Item | Value |
| --- | --- |
| Machine | Apple M1 Pro, arm64, 8 cores, 16 GB |
| Node | v26.10.0 |
| pnpm | 12.21.0 |
| Vite / Vitest | 8.3.8 / 5.1.0 |
| Working tree | clean at measurement time |

## Method

- **Data counts:** read `data/tasks/*.json` and `data/flags/*.json` directly with Node (no Vite transform).
- **Build:** `/usr/bin/time -p pnpm build` (this runs `validate:data` then `vite build`).
- **Payload:** `stat` on the resulting `dist/` files; `gzip -9 -c` for compressed sizes.
- **Search:** a temporary Vitest probe imported the real `buildIndex`/`search` from `src/search/index.ts`. It warmed up with 10 index builds, then measured 5 index builds and 200 queries (10 representative queries × 20 rounds) with `performance.now()`. The scaled case duplicated every task with a unique id to reach 1,396 tasks. The probe file was deleted afterwards — **no source or data files were changed**.
- **Tests:** `/usr/bin/time -p pnpm test`.

## Results

### Content / dataset

| Metric | Value |
| --- | --- |
| Task files / categories | 117 / 117 |
| Tasks | 698 |
| Variants | 1,090 |
| Tags / aliases / options | 2,996 / 1,441 / 70 |
| Raw task JSON | ~580.8 KiB |
| Flags / raw flag JSON | 12 / ~9.8 KiB |

### Build and test time

| Command | Result |
| --- | --- |
| `pnpm build` (incl. `validate:data`) | 1.99 s real |
| `vite build` only | 240 ms |
| PWA precache | 26 entries, 1,289.64 KiB (~1.26 MiB) |
| `pnpm test` | 8.09–8.83 s, 31 files / 150 tests passing |

### Shipped payload (`dist/`)

| Asset | Raw | gzip -9 |
| --- | ---: | ---: |
| `command-data-*.js` (all bundled JSON) | 480.50 kB | 92.8 kB |
| `vendor-react-*.js` | 218.77 kB | 67.4 kB |
| `index-*.js` (app code) | 176.15 kB | 39.4 kB |
| `vendor-schema-*.js` (zod) | 90.09 kB | 25.2 kB |
| `index-*.css` | 32.23 kB | 7.4 kB |
| `vendor-icons-*.js` | 19.45 kB | 7.0 kB |
| `vendor-search-*.js` (minisearch) | 17.50 kB | 5.7 kB |
| Fonts (woff/woff2) | 195.5 kB | — (already compressed) |
| Icons / images | 88.8 kB | — (already compressed) |
| **Total `dist/`** | **1,338,225 bytes (~1.28 MiB)** | — |
| **All JS** | **1,020,113 bytes** | **237,500 bytes (~232 KiB)** |

The command-data chunk is ~47% of raw JS but compresses well; it is a single eager chunk because all task JSON is imported at build time for offline use.

### Search latency (client-side, warm)

| Dataset | Index build (median, 5 runs) | Query mean / p50 / p95 / max (200 queries) |
| --- | ---: | --- |
| Bundled (698 tasks) | 13.5 ms | 0.246 / 0.209 / 0.514 / 1.423 ms |
| Scaled 2× (1,396 tasks) | 26.1 ms | 0.417 / 0.399 / 0.926 / 1.531 ms |

Search stays well under a frame at both sizes; index construction is a one-time startup cost proportional to dataset size. Note that this measures the `search()` function only, not React render time.

## Observations / candidate follow-ups (not done here)

1. **Test suite setup dominates:** Vitest reported jsdom environment creation at 43% of tracked time (31 separate environments). Switching to a shared/`vmThreads` environment could cut test wall time without touching app behavior.
2. **Startup index build:** ~14 ms on the bundled set is small but paid on load; a prebuilt index or lazy search module would remove it if startup ever becomes a target.
3. **Payload:** command-data + zod together are ~118 kB gzip. Zod is used for build-time validation and also ships to the client via the data loader; a build-time-only validation path would shrink the initial bundle.
4. **No browser FMP measurement was taken.** The PRD target is "first meaningful paint under 1 second on a normal laptop"; this baseline covers build/payload/JS only. A Lighthouse or `performance.mark()` pass in a real browser is still needed to confirm that criterion.

## How to reproduce

```sh
/usr/bin/time -p pnpm build
/usr/bin/time -p pnpm test
# Search numbers came from a temporary Vitest probe over buildIndex/search;
# recreate it if you need a direct comparison (see Method above).
```

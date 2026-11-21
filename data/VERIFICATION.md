# Verification log — checked 2026-11-20

Method: each command was compared against the official documentation page for its tool as of this date.
A task is `verified: true` (with `verifiedOn`) only when every variant matched the docs. Anything I could not confirm is `verified: false`.
Speed ranks are editorial ("typically faster"), never benchmarks, and were not verified.

## Versions / docs checked
| Tool | Version / state read | Docs |
|---|---|---|
| npm | 12.2.x (docs v12.2.3) | https://docs.npmjs.com/cli/v12/commands |
| pnpm | 12.x | https://pnpm.io/cli/install (+ approve-builds, patch, deploy, fetch, clean, self-update pages) |
| Yarn Berry | docs master 4.18.1-dev, 3.8.7 | https://yarnpkg.com/cli |
| Yarn Classic | 1.22.22 | https://classic.yarnpkg.com/en/docs/cli |
| Bun | current docs | https://bun.com/docs |
| Deno | 2.8 / 2.9 era | https://docs.deno.com |
| Corepack | 0.35 | https://github.com/nodejs/corepack |
| Node.js | docs v26.13.1 | https://nodejs.org/docs/latest/api/cli.html |
| fnm | 1.35 / 1.39 | https://github.com/Schniz/fnm |
| npm-check-updates | 22.2.9 | https://github.com/raineorshine/npm-check-updates |
| Next.js | docs updated 2026-09/10, changelog v16.4.0 | https://nextjs.org/docs/app/api-reference/cli |
| llama.cpp | master README, docs/build.md, tools/* READMEs | https://github.com/ggml-org/llama.cpp |

## Corrections made to existing data
- `install-frozen` Deno: now `deno ci` (`deno install --frozen` is not in the docs).
- `install-production` Yarn: `yarn workspaces focus --all --production`.
- `install-offline` Yarn: uses `YARN_ENABLE_OFFLINE_MODE=1` (setting `enableOfflineMode`).
- `inspect-global-path` Yarn Classic: `yarn global bin` (`yarn global dir` is not in the docs' subcommand list).
- `inspect-global-packages`: `npm ls -g`, `pnpm ls -g`.
- `add-from-git` npm: npm 12 blocks git dependencies by default; now needs `--allow-git`. Task left unverified.
- `add-peer-dependency`: Bun `--peer` added; npm note rewritten neutrally.
- Removed claims I could not confirm: "Alias: bun a / bun rm", "Bun starts faster than npm", `npm outdated` exit code, scoped-packages-private note, `npm ls --depth=0` note, and **all Bun `minVersion` values** (1.2, 1.2.15, 1.2.19 were unconfirmed).
- Added: `deno outdated [--update] [--latest]`, `bun audit fix`, `bun audit --prod`, `bun run --if-present`, `deno why`, `pnpm 12 pnx`, pnpm audit-fix writes to pnpm-workspace.yaml.
- Corepack: not bundled with Node 25+; install with `npm install -g corepack` (caveat + new task).
- `pnpm env` is deprecated → `pnpm runtime`.

## New content
- **Packs** (`packs.json`): js, node, nextjs, llama. Managers and categories carry `packs` / `pack`.
- **npm 12 / pnpm 12 / Deno supply-chain tasks:** approve-scripts, install-scripts, allow-scripts, allow-git, allow-remote, min-release-age, patch, stage, trust, sbom, find-dupes; pnpm approve-builds, patch, deploy, fetch, clean.
- **Next.js:** create-next-app (18 tasks, flags per task) and `next` CLI (23 tasks: dev, build, start, info, telemetry, typegen ≥15.5, upgrade ≥16.1, analyze ≥16.4, debug flags).
- **llama.cpp:** install scripts, CMake build backends, llama-cli / llama-completion flags, llama-server flags + endpoints, convert, quantize.
- **Node versions:** fnm (verified from its README), Volta, nvm, Node flags.

## Needs human review (unverified, `verified: false`)
- `update-all`, `update-to-latest` — Yarn `yarn up '*'` semantics not confirmed.
- `init-create-app` — Deno variant not confirmed.
- `inspect-versions` — Yarn `--fields` option not confirmed.
- `inspect-licenses` — `license-checker` flags confirmed in its README, but maintenance status unknown.
- `publish-set-registry` — Bun `printf` workaround.
- `link-local-package` — pnpm link semantics changed; not re-checked.
- `add-from-git`, `publish-scoped-public`, `publish-tag`, `publish-provenance` — some manager flags not re-read.
- `sc-approve-scripts` — Deno variant syntax not re-read.
- `adv-find-duplicates` (`pnpm dedupe --check`), `adv-pkg-edit`, `config-show`.
- All `node-*` tasks except `node-env-file`: nvm README was unreachable; Volta per-command syntax and Node `--run/--watch/--test/--max-old-space-size` bodies not read.
- **Not included at all** (no official doc reached): `llama-bench`, `llama-perplexity`.
- llama-server **default port** not confirmed (examples use `<port>` / 8080 from Docker docs). `llama cli` / `llama serve` come from the README quick start; their exact relationship to `llama-cli` / `llama-server` is not documented there.
- `-ngl` accepted values for llama-cli beyond a number were not confirmed (server accepts number/auto/all).
- `llama-server-chat` JSON body is the standard OpenAI shape; endpoint path confirmed, body not.

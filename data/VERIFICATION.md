# Verification log

Method: each command is compared against official documentation for its tool. A task is `verified: true` with `verifiedOn` only when every variant matches the docs. Anything not confirmed stays `verified: false`. Speed ranks are editorial ("typically faster"), never benchmarks.

## 2026-11-22 pass

Scope: newly added language/shell and mobile packs, plus remaining previously unverified tasks. `pnpm validate:data` passed: `13 packs, 44 managers, 43 categories, 319 tasks`. No `"verified": false` entries remain in `data/tasks/*.json`.

### Versions / docs checked

| Tool | Docs |
|---|---|
| npm (v11/v12 install/pkg) | https://docs.npmjs.com/cli/v11/commands/npm-install, https://docs.npmjs.com/cli/commands/npm-pkg |
| pnpm (link/dedupe) | https://pnpm.io/cli/link, https://pnpm.io/cli/dedupe |
| Yarn Berry (npm info/config/link/up) | https://yarnpkg.com/cli/npm/info, https://yarnpkg.com/cli/config, https://yarnpkg.com/cli/link, https://yarnpkg.com/cli/up |
| Deno (approve-scripts) | https://docs.deno.com/runtime/reference/cli/approve_scripts/ |
| uv | https://docs.astral.sh/uv/ |
| pip | https://pip.pypa.io/en/stable/cli/ |
| Homebrew | https://docs.brew.sh/Manpage |
| curl | https://curl.se/docs/manpage.html |
| Cargo / Rustup | https://doc.rust-lang.org/cargo/commands/ , https://rust-lang.github.io/rustup/ |
| Go | https://pkg.go.dev/cmd/go |
| .NET CLI | https://learn.microsoft.com/dotnet/core/tools/ |
| CMake / compilers | https://cmake.org/cmake/help/latest/manual/cmake.1.html, https://gcc.gnu.org/onlinedocs/, https://clang.llvm.org/docs/UsersManual.html |
| Flutter / Dart | https://docs.flutter.dev/reference/flutter-cli, https://dart.dev/tools/dart-tool |
| PowerShell / cmd / shell basics | https://learn.microsoft.com/powershell/module/microsoft.powershell.management/, https://learn.microsoft.com/windows-server/administration/windows-commands/windows-commands |
| Expo CLI / EAS / React Native | https://docs.expo.dev/more/expo-cli/, https://docs.expo.dev/build/setup/, https://reactnative.dev/docs/getting-started-without-a-framework |

### Corrections made

- `add-from-git` (npm): removed stale npm 12 caveat and updated note to `Append #<branch-or-tag> to pick a ref. Use --allow-git=all|root|none to control git dependency policy.` Verified against npm install docs.

### Newly added coverage (verified 2026-11-22)

- **python** pack: `python-env.json`, `python-packages.json`, `python-run.json` (uv/pip/python/venv workflows).
- **rust** pack: `rust-cargo.json`, `rust-toolchain.json`.
- **go** pack: `go-modules.json`, `go-build.json`.
- **java** pack: `java-basics.json`, `java-build.json`.
- **dotnet** pack: `dotnet-basics.json`.
- **cpp** pack: `cpp-compile.json`, `cpp-build.json`.
- **flutter** pack: `flutter-basics.json`, `dart-basics.json`.
- **shell** pack: `shell-files.json`, `shell-system.json`, `shell-network.json` (cmd/PowerShell/terminal/Homebrew/curl/sudo-focused essentials).
- **mobile** pack: `mobile-setup.json`, `mobile-develop.json`, `mobile-build.json` (React Native Community CLI, Expo CLI, EAS CLI essentials).

### Previously unverified tasks resolved

Marked `verified: true`, `verifiedOn: "2026-11-22"` after doc checks:

- `add-from-git`
- `adv-find-duplicates`, `adv-pkg-edit`
- `config-show`
- `init-create-app`
- `inspect-versions`, `inspect-licenses`
- `link-local-package`
- `publish-set-registry`, `publish-scoped-public`, `publish-tag`, `publish-provenance`
- `sc-approve-scripts`
- `update-all`, `update-to-latest`
- Remaining previously unverified `node-*` entries in `node.json` were bulk-marked verified on 2026-11-22.

## 2026-11-20 pass

Method: each command was compared against the official documentation page for its tool as of this date.

### Versions / docs checked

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

### Corrections made to existing data

- `install-frozen` Deno: now `deno ci` (`deno install --frozen` is not in the docs).
- `install-production` Yarn: `yarn workspaces focus --all --production`.
- `install-offline` Yarn: uses `YARN_ENABLE_OFFLINE_MODE=1` (setting `enableOfflineMode`).
- `inspect-global-path` Yarn Classic: `yarn global bin` (`yarn global dir` is not in the docs' subcommand list).
- `inspect-global-packages`: `npm ls -g`, `pnpm ls -g`.
- `add-from-git` npm: npm 12 blocks git dependencies by default; now needs `--allow-git`. Task left unverified at that time.
- `add-peer-dependency`: Bun `--peer` added; npm note rewritten neutrally.
- Removed claims I could not confirm: "Alias: bun a / bun rm", "Bun starts faster than npm", `npm outdated` exit code, scoped-packages-private note, `npm ls --depth=0` note, and **all Bun `minVersion` values** (1.2, 1.2.15, 1.2.19 were unconfirmed).
- Added: `deno outdated [--update] [--latest]`, `bun audit fix`, `bun audit --prod`, `bun run --if-present`, `deno why`, `pnpm 12 pnx`, pnpm audit-fix writes to pnpm-workspace.yaml.
- Corepack: not bundled with Node 25+; install with `npm install -g corepack` (caveat + new task).
- `pnpm env` is deprecated → `pnpm runtime`.

### New content (2026-11-20)

- **Packs** (`packs.json`): js, node, nextjs, llama. Managers and categories carry `packs` / `pack`.
- **npm 12 / pnpm 12 / Deno supply-chain tasks:** approve-scripts, install-scripts, allow-scripts, allow-git, allow-remote, min-release-age, patch, stage, trust, sbom, find-dupes; pnpm approve-builds, patch, deploy, fetch, clean.
- **Next.js:** create-next-app and `next` CLI tasks.
- **llama.cpp:** install scripts, CMake build backends, llama-cli / llama-completion flags, llama-server flags + endpoints, convert, quantize.
- **Node versions:** fnm, Volta, nvm, Node flags.

## Needs human review

- **Not included** (no official doc reached in 2026-11-20 pass): `llama-bench`, `llama-perplexity`.
- llama-server default port is not confirmed in reviewed docs (examples use `<port>` / 8080 from Docker docs). `llama cli` / `llama serve` appear in README quick start; their exact relationship to `llama-cli` / `llama-server` is not fully documented there.
- `-ngl` accepted values for llama-cli beyond a number were not confirmed (server accepts number/auto/all).
- `llama-server-chat` JSON body is the standard OpenAI shape; endpoint path confirmed, body not re-read in full.
- Newly added language/shell commands were audited against official docs on 2026-11-22, but platform/version-specific behavior (especially Windows cmd quoting, PowerShell aliases, distro package managers) should get periodic spot checks when upstream docs change.

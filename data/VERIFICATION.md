# Verification log

Method: each command is compared against official documentation for its tool. A task is `verified: true` with `verifiedOn` only when every variant matches the docs. Anything not confirmed stays `verified: false`. Speed ranks are editorial ("typically faster"), never benchmarks.

## 2026-11-23 per-category completion pass

Scope: the last 29 unverified tasks, across 12 categories. Every variant was checked against the official docs linked below; all matched, so each task is now `verified: true` with `verifiedOn: "2026-11-23"`. Task- and variant-level `unverified` verification records were replaced with `verified-docs` records, and `verified: false` / `verification.status: "unverified"` no longer appear anywhere in `data/tasks/*.json`. No commands were changed. Data-only pass: `pnpm validate:data`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm check:contrast` all passed.

### Per-task docs checked

| Task | Official docs |
|---|---|
| `apt-add-repository` | https://manpages.ubuntu.com/manpages/jammy/man1/add-apt-repository.1.html |
| `apt-keyring-add` | https://manpages.ubuntu.com/manpages/jammy/man8/apt-key.8.html, https://manpages.ubuntu.com/manpages/jammy/man5/sources.list.5.html |
| `aws-configure-profile` | https://docs.aws.amazon.com/cli/latest/reference/configure/index.html |
| `aws-configure-list` | https://docs.aws.amazon.com/cli/latest/reference/configure/index.html |
| `aws-configure-set-region` | https://docs.aws.amazon.com/cli/latest/reference/configure/index.html |
| `aws-ec2-list` | https://docs.aws.amazon.com/cli/latest/reference/ec2/describe-instances.html, https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-filter.html |
| `aws-ec2-start` | https://docs.aws.amazon.com/cli/latest/reference/ec2/start-instances.html |
| `aws-ec2-stop` | https://docs.aws.amazon.com/cli/latest/reference/ec2/stop-instances.html |
| `aws-iam-whoami` | https://docs.aws.amazon.com/cli/latest/reference/sts/get-caller-identity.html |
| `aws-iam-list-users` | https://docs.aws.amazon.com/cli/latest/reference/iam/list-users.html, https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-filter.html |
| `aws-iam-list-roles` | https://docs.aws.amazon.com/cli/latest/reference/iam/list-roles.html, https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-filter.html |
| `aws-lambda-invoke` | https://docs.aws.amazon.com/cli/latest/reference/lambda/invoke.html |
| `aws-lambda-list` | https://docs.aws.amazon.com/cli/latest/reference/lambda/list-functions.html, https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-filter.html |
| `aws-lambda-logs` | https://docs.aws.amazon.com/lambda/latest/dg/monitoring-cloudwatchlogs.html, https://docs.aws.amazon.com/cli/latest/reference/logs/tail.html |
| `aws-logs-tail` | https://docs.aws.amazon.com/cli/latest/reference/logs/tail.html |
| `aws-logs-filter` | https://docs.aws.amazon.com/cli/latest/reference/logs/filter-log-events.html |
| `aws-logs-list-groups` | https://docs.aws.amazon.com/cli/latest/reference/logs/describe-log-groups.html, https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-filter.html |
| `aws-s3-list` | https://docs.aws.amazon.com/cli/latest/reference/s3/ls.html |
| `aws-s3-upload` | https://docs.aws.amazon.com/cli/latest/reference/s3/cp.html |
| `aws-s3-sync` | https://docs.aws.amazon.com/cli/latest/reference/s3/sync.html |
| `net-certs-inspect` | https://docs.openssl.org/master/man1/openssl-x509/ |
| `net-certs-verify-chain` | https://docs.openssl.org/master/man1/openssl-verify/ |
| `net-certs-generate-key` | https://docs.openssl.org/master/man1/openssl-genpkey/ |
| `net-certs-remote-tls` | https://docs.openssl.org/master/man1/openssl-s_client/ |
| `net-diagnostics-trace-route` | https://man.openbsd.org/traceroute |
| `net-dns-mx-record` | https://bind9.readthedocs.io/en/latest/manpages.html |
| `net-dns-reverse` | https://bind9.readthedocs.io/en/latest/manpages.html |
| `net-transfer-rsync-sync` | https://download.samba.org/pub/rsync/rsync.1.html |
| `pg-tables-sizes` | https://www.postgresql.org/docs/current/monitoring-stats.html, https://www.postgresql.org/docs/current/functions-admin.html |

Notes on specific checks:

- `add-apt-repository ppa:<owner>/<name>` uses the documented `ppa` shortcut form (kept for backwards compatibility); the man page confirms PPA support is Ubuntu-specific and provided by `software-properties-common`.
- The keyring command follows the `apt-key(8)` deprecation guidance and `sources.list(5)` `Signed-By` section: `/etc/apt/keyrings` is the recommended operator-managed keyring location and the binary `.gpg` format is created with `gpg --dearmor`.
- BIND 9 `nslookup` docs confirm command-line `-type=MX` (via the `type=value` option) and that an IP first argument returns the corresponding PTR name.
- PostgreSQL `pg_statio_user_tables.relid` (OID of a table) and `pg_total_relation_size` / `pg_size_pretty` are confirmed in the current docs.

### Needs human review

None from this pass — every remaining unverified task was confirmed against official documentation. The existing notes from earlier passes still apply.

## 2026-11-23 pass

Scope: newly added Docker and Kubernetes packs. `pnpm validate:data` passed: `15 packs, 51 managers, 55 categories, 505 tasks` (186 new tasks, all `verified: true`, `verifiedOn: "2026-11-23"`).

### Versions / docs checked

| Tool / area | Docs |
|---|---|
| Docker image build | https://docs.docker.com/reference/cli/docker/buildx/build/, https://docs.docker.com/reference/cli/docker/image/build/ |
| Docker image pull / push / tag / ls / inspect / history | https://docs.docker.com/reference/cli/docker/image/pull/, https://docs.docker.com/reference/cli/docker/image/push/, https://docs.docker.com/reference/cli/docker/image/tag/, https://docs.docker.com/reference/cli/docker/image/ls/, https://docs.docker.com/reference/cli/docker/image/inspect/, https://docs.docker.com/reference/cli/docker/image/history/ |
| Docker image save / load / rm / prune | https://docs.docker.com/reference/cli/docker/image/save/, https://docs.docker.com/reference/cli/docker/image/load/, https://docs.docker.com/reference/cli/docker/image/rm/, https://docs.docker.com/reference/cli/docker/image/prune/ |
| Docker container run / ls / exec / logs / cp | https://docs.docker.com/reference/cli/docker/container/run/, https://docs.docker.com/reference/cli/docker/container/ls/, https://docs.docker.com/reference/cli/docker/container/exec/, https://docs.docker.com/reference/cli/docker/container/logs/, https://docs.docker.com/reference/cli/docker/container/cp/ |
| Docker container lifecycle / inspect / monitor | https://docs.docker.com/reference/cli/docker/container/start/, https://docs.docker.com/reference/cli/docker/container/stop/, https://docs.docker.com/reference/cli/docker/container/restart/, https://docs.docker.com/reference/cli/docker/container/pause/, https://docs.docker.com/reference/cli/docker/container/unpause/, https://docs.docker.com/reference/cli/docker/container/wait/, https://docs.docker.com/reference/cli/docker/container/inspect/, https://docs.docker.com/reference/cli/docker/container/stats/, https://docs.docker.com/reference/cli/docker/container/top/, https://docs.docker.com/reference/cli/docker/container/port/, https://docs.docker.com/reference/cli/docker/container/rm/, https://docs.docker.com/reference/cli/docker/container/prune/, https://docs.docker.com/reference/cli/docker/container/update/ |
| Docker Compose | https://docs.docker.com/reference/cli/docker/compose/, https://docs.docker.com/reference/cli/docker/compose/up/, https://docs.docker.com/reference/cli/docker/compose/down/, https://docs.docker.com/reference/cli/docker/compose/ps/, https://docs.docker.com/reference/cli/docker/compose/logs/, https://docs.docker.com/reference/cli/docker/compose/exec/, https://docs.docker.com/reference/cli/docker/compose/run/, https://docs.docker.com/reference/cli/docker/compose/pull/, https://docs.docker.com/reference/cli/docker/compose/build/, https://docs.docker.com/reference/cli/docker/compose/config/, https://docs.docker.com/reference/cli/docker/compose/restart/, https://docs.docker.com/reference/cli/docker/compose/stop/, https://docs.docker.com/reference/cli/docker/compose/start/, https://docs.docker.com/reference/cli/docker/compose/wait/, https://docs.docker.com/reference/cli/docker/compose/top/, https://docs.docker.com/reference/cli/docker/compose/images/, https://docs.docker.com/reference/cli/docker/compose/version/ |
| Docker Buildx | https://docs.docker.com/reference/cli/docker/buildx/, https://docs.docker.com/reference/cli/docker/buildx/create/, https://docs.docker.com/reference/cli/docker/buildx/use/, https://docs.docker.com/reference/cli/docker/buildx/ls/, https://docs.docker.com/reference/cli/docker/buildx/inspect/, https://docs.docker.com/reference/cli/docker/buildx/rm/, https://docs.docker.com/reference/cli/docker/buildx/du/, https://docs.docker.com/reference/cli/docker/buildx/prune/, https://docs.docker.com/reference/cli/docker/buildx/version/, https://docs.docker.com/reference/cli/docker/buildx/bake/, https://docs.docker.com/reference/cli/docker/buildx/imagetools/inspect/ |
| Docker registry / system / contexts | https://docs.docker.com/reference/cli/docker/login/, https://docs.docker.com/reference/cli/docker/logout/, https://docs.docker.com/reference/cli/docker/search/, https://docs.docker.com/reference/cli/docker/info/, https://docs.docker.com/reference/cli/docker/version/, https://docs.docker.com/reference/cli/docker/system/df/, https://docs.docker.com/reference/cli/docker/system/prune/, https://docs.docker.com/reference/cli/docker/context/ls/, https://docs.docker.com/reference/cli/docker/context/use/, https://docs.docker.com/reference/cli/docker/context/create/, https://docs.docker.com/reference/cli/docker/system/events/ |
| Docker networks / volumes | https://docs.docker.com/reference/cli/docker/network/create/, https://docs.docker.com/reference/cli/docker/network/ls/, https://docs.docker.com/reference/cli/docker/network/inspect/, https://docs.docker.com/reference/cli/docker/network/connect/, https://docs.docker.com/reference/cli/docker/network/disconnect/, https://docs.docker.com/reference/cli/docker/network/rm/, https://docs.docker.com/reference/cli/docker/network/prune/, https://docs.docker.com/reference/cli/docker/volume/create/, https://docs.docker.com/reference/cli/docker/volume/ls/, https://docs.docker.com/reference/cli/docker/volume/inspect/, https://docs.docker.com/reference/cli/docker/volume/rm/, https://docs.docker.com/reference/cli/docker/volume/prune/ |
| kubectl basics / debug / config | https://kubernetes.io/docs/reference/kubectl/quick-reference/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_get/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_describe/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_explain/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_api-resources/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_api-versions/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_cluster-info/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_version/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_exec/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_attach/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_port-forward/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_cp/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_events/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_top/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_debug/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_auth/ |
| kubectl workloads | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_apply/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_create/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_run/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_delete/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_edit/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_patch/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_scale/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_autoscale/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_rollout/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_wait/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_label/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_annotate/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_drain/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_cordon/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_uncordon/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_taint/, https://kubernetes.io/docs/reference/kubectl/generated/kubectl_diff/ |
| Kubernetes config / RBAC / Secrets | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_config/, https://kubernetes.io/docs/tasks/configmap-secret/managing-secret-using-kubectl/ |
| Helm | https://helm.sh/docs/helm/helm_repo_add/, https://helm.sh/docs/helm/helm_repo_update/, https://helm.sh/docs/helm/helm_repo_list/, https://helm.sh/docs/helm/helm_repo_remove/, https://helm.sh/docs/helm/helm_search_repo/, https://helm.sh/docs/helm/helm_install/, https://helm.sh/docs/helm/helm_upgrade/, https://helm.sh/docs/helm/helm_uninstall/, https://helm.sh/docs/helm/helm_list/, https://helm.sh/docs/helm/helm_status/, https://helm.sh/docs/helm/helm_history/, https://helm.sh/docs/helm/helm_rollback/, https://helm.sh/docs/helm/helm_template/, https://helm.sh/docs/helm/helm_lint/, https://helm.sh/docs/helm/helm_show_values/, https://helm.sh/docs/helm/helm_show_chart/, https://helm.sh/docs/helm/helm_show_readme/, https://helm.sh/docs/helm/helm_get_values/, https://helm.sh/docs/helm/helm_get_manifest/, https://helm.sh/docs/helm/helm_get_notes/, https://helm.sh/docs/helm/helm_create/, https://helm.sh/docs/helm/helm_dependency_update/, https://helm.sh/docs/helm/helm_dependency_build/, https://helm.sh/docs/helm/helm_package/, https://helm.sh/docs/helm/helm_pull/, https://helm.sh/docs/helm/helm_push/ |
| kind | https://kind.sigs.k8s.io/docs/user/quick-start/, https://kind.sigs.k8s.io/docs/user/configuration/, https://kind.sigs.k8s.io/docs/user/local-registry/ |
| minikube | https://minikube.sigs.k8s.io/docs/commands/start/, https://minikube.sigs.k8s.io/docs/commands/stop/, https://minikube.sigs.k8s.io/docs/commands/delete/, https://minikube.sigs.k8s.io/docs/commands/status/, https://minikube.sigs.k8s.io/docs/commands/dashboard/, https://minikube.sigs.k8s.io/docs/commands/image/, https://minikube.sigs.k8s.io/docs/commands/service/, https://minikube.sigs.k8s.io/docs/commands/kubectl/, https://minikube.sigs.k8s.io/docs/commands/addons/, https://minikube.sigs.k8s.io/docs/commands/ssh/, https://minikube.sigs.k8s.io/docs/commands/ip/, https://minikube.sigs.k8s.io/docs/commands/logs/ |

### Needs human review

The following were seen in older or third-party material but were not confirmed on the official pages fetched in this pass, so they were left out of the data:

- `helm install|upgrade --atomic` — current Helm docs document `--rollback-on-failure` instead.
- `helm dependency add` — no such documented subcommand; `build`, `list` and `update` are documented.
- `docker buildx install` — no such documented subcommand; Buildx is bundled with Docker Desktop and Engine.
- `docker secret` (Swarm-only) — subcommand flags were not verified in this pass.
- `helm push` with an explicit `oci://` example — the generic `helm push <chart> <remote>` form is documented; the OCI URL shape was not shown on the fetched page.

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

## 2026-11-23 Tauri, Electron, Ruby and Rails packs

Four new offline packs were added: `tauri` (26 commands), `electron` (18), `ruby` (34) and `rails` (42). Existing packs and command content were not changed; existing npm/pnpm/Yarn/Bun/Deno/Cargo managers were only extended with membership in the new packs.

### Official docs checked

| Pack | Official docs |
|---|---|
| Tauri | https://v2.tauri.app/reference/cli/ , https://v2.tauri.app/start/create-project/ |
| Electron | https://electronjs.org/docs/latest/tutorial/installation , https://electronjs.org/docs/latest/tutorial/tutorial-first-app , https://electronjs.org/docs/latest/tutorial/tutorial-packaging , https://electronjs.org/docs/latest/tutorial/application-distribution |
| Electron Forge | https://www.electronforge.io/cli , https://www.electronforge.io/import-existing-project |
| RubyGems / Bundler | https://guides.rubygems.org/command-reference/ , https://guides.rubygems.org/command-reference/bundle/ |
| Rake | https://ruby.github.io/rake/ , https://ruby.github.io/rake/doc/command_line_usage_rdoc.html |
| Ruby / IRB | https://www.ruby-lang.org/en/documentation/quickstart/ , https://docs.ruby-lang.org/en/3.4/ruby/options_md.html |
| Ruby `ri` | https://ruby.github.io/rdoc/RI_md.html |
| Rails | https://guides.rubyonrails.org/command_line.html , https://guides.rubyonrails.org/getting_started.html |

Every command in these packs is now marked `verified: true` with `verifiedOn: "2026-11-23"` and a `verified-docs` record. The Ruby options page confirms `ruby -v`, `ruby -e '<code>'`, `ruby -c <path>`, and script-file invocation (`ruby t.rb`); the RDoc `ri` page confirms `ri <name>` for class/module lookup. No commands were changed in this verification pass. Speed ranks are editorial ("typically faster"), never benchmarks.

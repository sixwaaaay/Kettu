# Contributing to Mori

[简体中文](./CONTRIBUTING.zh-CN.md)

Mori is an independent fork of Kettu for local and SSH workspaces. Follow
[AGENTS.md](./AGENTS.md) for the engineering, interface, security, dependency and Git rules.
The [SSH/container guide](./docs/ssh-containers.md) covers deployment, shared homes, stable server
IDs and preview packages; the [workflow audit](./docs/mori-workflows.md) covers the user journey.

## Scope and review

Keep changes focused and describe the concrete problem, resulting behavior and validation.
Use a feature branch based on the Mori revision you intend to extend, and state that base in a
review when it matters. Do not assume an upstream branch or upstream release is a Mori build.

Read and verify the diff before submitting it, including changes produced with coding tools.
UI changes need before/after evidence in light and dark themes, at both small and large window
sizes. Use existing components, icon primitives and theme tokens. New dependencies require the
maintainer's approval under the rules in AGENTS.md.

Commit and review titles use English Conventional Commits, with an imperative subject of at
most 50 characters and a body explaining why. Preserve the license and copyright notices in
[LICENSE](./LICENSE), [LICENSE-EXCEPTION](./LICENSE-EXCEPTION) and third-party source files.
Upstream authorship belongs in attribution, not in Mori's product name, artwork or sign-in flow.

Do not publish credentials, private keys or unredacted diagnostics in bug reports. Include
reproduction steps, OS/architecture, Mori version and whether the work runs locally or on an
SSH server. Identify different servers with different stable IDs rather than sharing private
hostnames or authentication material.

## Run from source

Use Node.js 22.13 or newer and the pnpm version pinned in `package.json`:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Development uses the separate `Mori Dev` profile. `MORI_USER_DATA` selects another profile when
running multiple checkouts; give each a different debugging port too. For example, in PowerShell:

```powershell
$env:MORI_USER_DATA = 'C:\temp\mori-feature'
$env:REMOTE_DEBUGGING_PORT = '9223'
pnpm dev
```

These variables belong only to that development shell. Keep development profiles separate from
installed Mori profiles. Each controller needs its own working system OpenSSH configuration.
Mori uploads the matching bundled daemon and starts it detached on a server; local development
does not require installing a system service.

## Check changes

GitHub Actions are disabled for this fork. Run the relevant checks locally:

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

The standard build checks types and creates the desktop, daemon, web and viewer bundles in
`out/`. `pnpm build:only` skips type checking. Test scope and the prohibition on UI unit tests are
specified in AGENTS.md; use its existing render and GUI smoke workflows for interface changes.
Record actual results, known failures and platform limitations instead of treating unexecuted
checks as passing.

After building, run the real desktop GUI checks in temporary profiles:

```sh
node tools/gui-smoke/run.mjs --app <electron-executable> --arg .
node tools/gui-smoke/run.mjs --app <electron-executable> --arg . --locale zh-CN --sidebar activity
```

Replace `<electron-executable>` with the installed Electron binary, such as
`node_modules/electron/dist/electron.exe` on Windows. Keep Chromium's sandbox enabled.
Reports and screenshots go to `gui-smoke-results/`. Inspect the changed flows in light and dark
modes as well; the automated page walk does not establish a real SSH deployment.

## Artwork and packages

Mori's original app and tray artwork is generated from `tools/brand/mori.mjs`. Regenerate it
with the repository's Electron runtime:

```sh
node node_modules/electron/cli.js tools/brand/build.mjs
```

Commit the generated artwork with its source so desktop, tray, web and installer marks stay
consistent. Internal compatibility keys may retain historical names; do not rename persisted
keys or protocols as a substitute for replacing visible branding.

Build the daemon on its target OS/architecture and place its checked archive in
`resources/ssh-packages/` before packaging a desktop controller. Follow the SSH/container guide
for the exact prerequisites and offline installation commands. Missing fork archives must
produce an installation error rather than fetching an upstream release.

For a Windows x64 preview, after `pnpm build` and preparing those archives:

```sh
pnpm exec electron-builder --win nsis --x64 --publish never --config.directories.output=dist/mori-preview
```

Use an output folder separate from any unpacked app currently running. macOS and Linux packages
must be built and checked with their target's native requirements; build the macOS Dock and
process-control helpers before packaging on macOS. Optional computer-use, remote-desktop and
native browser helpers need their own build/fetch commands in `package.json`; report their
absence honestly in a preview.

No command above publishes a release. App updates are manual for this fork. The retained generic
web/relay development scripts and upstream compatibility modules are not Mori's supported
account or deployment flow. Agent-provider authentication and updates remain separate from
application accounts and application updates.

# SSH servers with a shared home

This fork uses the system OpenSSH client to reach a Mori daemon on each server. The SSH login
authorizes adding the controller's device key; all subsequent session, terminal and file traffic
uses SSH forwarding to a loopback listener. No Kettu account, relay, public listener or systemd
service is needed. TCP forwarding must be allowed by sshd.

## Install beside Kettu

The fork is named **Mori**. Its public identity is separate from upstream:

| Integration                                   | Mori identity                                  |
| --------------------------------------------- | ---------------------------------------------- |
| Application / Windows AppUserModelID          | `io.github.sixwaaaay.mori`                     |
| Installed profile                             | `Mori` under the OS application-data directory |
| Development profile                           | `Mori Dev`; optional `MORI_USER_DATA` override |
| Home-managed agents, harnesses and worktrees  | `~/.mori/`                                     |
| External links                                | `mori://`                                      |
| Linux launcher and autostart                  | `mori.desktop`                                 |
| Native browser host                           | `io.github.sixwaaaay.mori`                     |
| Daemon command / optional legacy service unit | `mori` / `mori.service`                        |

The profile is selected before Electron takes its single-instance lock. A second Mori opens
the existing Mori; Kettu uses its own profile and lock. Installation, shortcuts, icon updates,
updater caches and uninstall operations use Mori's identity. No upstream profile is imported
or moved automatically. Keep explicit `--user-data-dir` overrides separate too.

Project files and third-party agent sign-ins are still shared when you deliberately select the
same folders. A global keyboard shortcut can belong to only one application at a time; configure
different shortcuts if you enable them in both. Kettu's store browser connector targets Kettu's
native host and remains with Kettu. Mori's built-in browser and Chrome direct mode work without
it; extension mode requires a separately adapted connector targeting Mori's host. Upstream app
and browser-extension update downloads are disabled. A Mori daemon refuses self-update; deploy a
new package built by the controller when upgrading it.

## Windows quick start

For the local x64 preview build, run `dist/Mori-0.0.2-x64-setup.exe`. Copy that installer to
another Windows x64 computer to install Mori there; neither Node.js nor pnpm is needed on that
computer. This preview is unsigned, so Windows may show an unknown-publisher warning. Its
bundled server archive currently supports Linux x64 with glibc 2.28 or newer; Linux arm64 needs
a separately built archive.

To run this preview without installing, launch `dist/mori-0.0.2/win-unpacked/Mori.exe`.
Keep the entire `win-unpacked` directory together when moving that version. From source,
`pnpm dev` builds and runs the development app in its separate `Mori Dev` profile.

Each controller needs the system OpenSSH client and its own working SSH key/configuration.
Before adding a server in Mori, verify the login from that controller's terminal:

```powershell
ssh liuwei@pro6000x2
ssh liuwei@l20x4
```

Use key or ssh-agent authentication for Mori's noninteractive connections. The desktop uploads
its bundled daemon archive on the first connection and starts it detached automatically; the
server needs no separate Node.js installation, root access, systemd or additional public port.
See the prerequisites below for the small set of server-side utilities it does need.

## Connect a controller

1. Install and run Mori, or build this fork's desktop application with a matching fork daemon
   archive available as described below. An upstream desktop release does not contain these changes.
2. Open Settings > Computers > Add computer, or use New session > computer picker > Connect
   server. For containers with a shared home, choose manual entry and enter an SSH alias or
   `user@host`, port/key if needed, and a **Stable server ID**, such as `pro6000x2`. The OpenSSH
   config list uses the server-side ID or hostname unless you switch to manual entry.
3. On every other controller, enter the same server ID for this server. An SSH alias may differ
   between controllers. Use a different server ID for every container sharing the home.
4. Select the server in the desktop. Its existing Mori sessions are listed automatically; open
   one to read its history and continue working. External CLI sessions are not imported.

### Start a project or session on the server

The computer picker below the New session input can connect a first SSH server directly. After
connecting, select that server in the picker, then choose Open project from the adjacent project
picker. Its folder browser reads the server's filesystem; use New folder to create a project
directory there, then open it. Choose an agent and model and send a message to start the session
on that server. Agent installations and provider sign-ins belong to the server too.

Settings > Computers > the server also has Open or create project and New scratch session
actions. The former uses the same remote folder browser; the latter starts without a project.
Another controller connected to that server sees the project and session automatically.

Settings > Agent SSH tools is a separate inventory for agents to use SSH as a tool. Adding a
server only to that inventory does not create a work computer or run Mori sessions there. The
page's Connect server action opens the same work-computer connection flow as New session.

IDs contain 1-128 ASCII letters, digits, dots, underscores or hyphens and start with a letter or
digit. The ID is a storage namespace, not a secret or an authentication credential. Changing it
selects another namespace rather than renaming the old server. Two live servers must never use
the same ID and shared home: their persistent stores would refer to the same files.

When the field is empty, the server uses `MORI_SERVER_ID`, then `/etc/mori/server-id`, then its
hostname. Supply `/etc/mori/server-id` through a separate bind mount for each container if you
prefer server-side configuration. Do not put a single ID in a shared home shell profile. An
explicit ID in the desktop takes precedence over server-side configuration.

## Storage and restarts

Let `scope` be the first 24 hexadecimal characters of SHA-256 of the ID, without a trailing newline.

| Contents                                     | Location                                   | Survives container replacement |
| -------------------------------------------- | ------------------------------------------ | ------------------------------ |
| Identity, paired devices, settings, sessions | `$HOME/.local/share/mori/servers/<scope>/` | Yes, when home is retained     |
| Fork executable and versions                 | `$HOME/.local/share/mori/ssh/<scope>/`     | Yes                            |
| Control socket and startup lock              | `/tmp/mori-<uid>-<scope>/`                 | No                             |
| Detached process output                      | `<data>/logs/detached-output.log`          | Yes                            |

The runtime directory is private, owned by the login user, and checked before use. A fresh
container cannot mistake a PID recorded in the shared home for a local running daemon. Two
controllers racing to connect use the existing control-socket lock to converge on one daemon;
initial installation is serialized with `flock` per server ID.

`ssh-setup` starts a missing daemon with Node's POSIX detached spawn (`setsid`), closed stdin,
and redirected output. Closing SSH or the desktop leaves it running. It starts again lazily on
the next connection after a container restart; no init system is involved. This does not defeat
container/process lifetime policies that explicitly kill all processes when an SSH login exits.

Container replacement destroys running agent processes, terminals and in-memory state. Retained
session history and identity are loaded again; continuing an agent depends on that harness's
resume support. It cannot restore a destroyed shell process. Keep the same UID, home mount and
server ID when replacing a container, and preserve project paths used by existing sessions.

For manual administration, always name the same ID used by the controllers:

```sh
export MORI_SERVER_ID=pro6000x2
scope=$(printf %s "$MORI_SERVER_ID" | sha256sum | cut -c1-24)
daemon="$HOME/.local/share/mori/ssh/$scope/bin/mori"
"$daemon" status
"$daemon" stop
"$daemon" restart
```

`restart` starts a stopped daemon as well. Restarting a busy daemon requires confirmation or
`--force`; it interrupts active work. `stop` deliberately stops it, but another controller can
start it again by connecting. Uninstall affects only the chosen server namespace. Keep history
unless you explicitly choose to remove data.

## Build and distribute the daemon

Server prerequisites: Linux x64 or arm64 with glibc (not Alpine/musl), a writable home and `/tmp`,
POSIX `sh`, `tar`, `flock`, and `sha256sum` or `shasum`. OpenSSH must accept noninteractive key or
agent authentication and TCP forwarding. Verify a first-time SSH host key with your normal SSH
client before adding the host. Password prompts are not implemented in Mori's background SSH.
Preserve the SSH server's host keys across container replacement, or verify the replacement's
new keys through your normal SSH workflow before reconnecting. Mori retains OpenSSH's host-key
checks.

Build on the target OS/architecture with Node and pnpm from `package.json`:

```sh
pnpm install --frozen-lockfile
pnpm build:only
pnpm fetch:device-helpers
node tools/daemon/package.mjs --out dist/daemon
```

Linux needs a C++ toolchain, Python and Node headers to compile `node-pty`. Native helpers need
Rust; the helper fetcher reports optional helpers it could not build. Build native addons on a
distribution with a glibc baseline no newer than your servers. The existing
`tools/daemon/build-pty-linux.mjs` can produce the older glibc baseline for distribution.

Copy `dist/daemon/mori-daemon-<os>-<arch>.tar.gz` to `resources/ssh-packages/` on each controller
before building its desktop installer, or set `MORI_PACKAGES` to an absolute archive directory
before starting the app. The desktop installer includes archives from that directory. Do not use
upstream archives: they have a different startup and storage policy. Missing archives produce an
installation error instead of downloading an upstream release. No SSH server internet access is
needed for installation; individual coding agents may still need their own providers/network.

An existing fork daemon is reused without automatic upgrades or restarts, preserving active
sessions. Remote upgrade through the upstream update service is disabled. For an upgrade, stop
work, stop the daemon for that ID, replace its scoped installation with a newly built fork
archive using `tools/daemon/install.sh --local-archive <file> --no-service`, and reconnect.
Export `MORI_INSTALL_ROOT="$HOME/.local/share/mori/ssh/$scope"` before running that installer.
The desktop and daemon package versions must match on initial installation.

### Manual offline installation

Automatic installation through the desktop is the normal path. For an offline or administrator
installation, copy these three files to one directory on the server:

- `resources/ssh-packages/mori-daemon-linux-x64.tar.gz`
- `resources/ssh-packages/mori-daemon-linux-x64.tar.gz.sha256`
- `tools/daemon/install.sh`

Then run the following in that directory, choosing the same server ID as the controllers:

```sh
export MORI_SERVER_ID=pro6000x2
scope=$(printf %s "$MORI_SERVER_ID" | sha256sum | cut -c1-24)
export MORI_INSTALL_ROOT="$HOME/.local/share/mori/ssh/$scope"
export MORI_CHECKSUMS="$(cat mori-daemon-linux-x64.tar.gz.sha256)"
sh ./install.sh --version 0.0.2 --local-archive "$PWD/mori-daemon-linux-x64.tar.gz" --no-service
"$MORI_INSTALL_ROOT/bin/mori" restart
"$MORI_INSTALL_ROOT/bin/mori" status
```

The commands above match the current local preview package. For later builds, use their matching
version, archive and checksum. Supply `MORI_CHECKSUMS` for a manual upgrade as well: the installer
refuses an unchecked local archive. Stop active work and the scoped daemon before replacing an
existing installation. `restart` starts a detached process; `run` stays in the foreground.

## Development boundaries

The SSH profile is enforced when loading/updating settings and at the production remote-host
process boundary. Production also rejects raw TCP dialing and does not initialize WebRTC/P2P.
The generic transport/protocol modules remain for compatibility and their existing tests; they
are not enabled by the desktop or daemon entry points. Port forwarding intentionally requested
inside an SSH connection remains available.

All GitHub Actions workflows have been removed from this fork, and repository Actions are
disabled. Checks are run locally; see `CONTRIBUTING.md`. The old release-based Dockerfile and
upstream install/update scripts are compatibility tooling, not the way to install this fork.

## Browser integration

Mori has its own native browser-host identity. The upstream store extension targets Kettu and
is not a Mori connector. Use the built-in browser or Chrome direct mode. Extension mode is for
an independently adapted connector; this preview does not distribute one.

## First launch and application accounts

Setup offers an SSH work server or this computer. No application account is required. Existing
preview profiles interrupted at the former sign-in step return to work-computer selection.
Agent-provider and third-party MCP authorizations remain independent and are configured on the
work computer that runs them. See [the workflow audit](./mori-workflows.md) for the full journey.

# Mori

[简体中文](README.zh-CN.md) · [Upstream](https://github.com/KettuAI/Kettu) · [Container guide](docs/ssh-containers.md)

A desktop workbench for coding agents, adapted for connecting directly to SSH servers and Linux
containers. This fork builds on Kettu by KettuAI and keeps its agent, session and terminal UI.

Mori installs alongside Kettu with its own application ID, profile, single-instance lock, URL
scheme and background registrations. It does not migrate or open Kettu's profile automatically.

- Each controller connects with the system OpenSSH client; no Kettu account or relay is required.
- A daemon starts on demand with a detached POSIX process. It keeps running after SSH disconnects
  and requires no systemd.
- Every controller paired to a server can discover and continue that server's Mori sessions.
- A configurable stable server ID isolates installations, identities and session stores when
  several containers share one home directory.
- Retained home data survives container replacement. Runtime sockets live in local /tmp;
  destroyed agent and terminal processes cannot be brought back from session records.
- Cloud/relay access, LAN listeners, P2P and automatic upstream updates are disabled in production.
- The daemon refuses upstream self-updates; publish upgrades by distributing a new fork package.
- All GitHub Actions workflows are removed and repository Actions are disabled.

## Use

Build this fork's desktop app and a daemon package for the server's OS/architecture. Put the
archive in resources/ssh-packages before packaging the desktop, or point MORI_PACKAGES at
an archive directory when starting it. Upstream release binaries do not include these changes.

In Settings > Computers > Add, enter the SSH address and a **Stable server ID**. Use the same ID
on every controller connecting to that server. For example, all controllers use pro6000x2 for
one server and l20x4 for the other, even though both servers share home.

See the [container guide](docs/ssh-containers.md) for storage paths, prerequisites, package builds,
manual start/stop, upgrades and restart behavior. Development commands and local checks live in
[CONTRIBUTING.md](CONTRIBUTING.md).

## Maintenance and license

The fork's policy and server scoping live in small modules beside the existing daemon and SSH
code. The generic upstream protocol modules remain available to their tests; production entry
points enforce the SSH profile.

Kettu is AGPL-3.0 with an additional permission for affectUI. See [LICENSE](LICENSE) and
[LICENSE-EXCEPTION](LICENSE-EXCEPTION). Existing copyright and third-party notices are retained.

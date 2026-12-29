# Mori

An independent desktop workbench for coding agents on your own computers and SSH servers.

[简体中文](./README.zh-CN.md) · [Setup and container guide](./docs/ssh-containers.md) · [Workflow guide](./docs/mori-workflows.md)

Mori connects over your system OpenSSH client. The desktop deploys a bundled daemon, starts it
in the background, and shows that server's projects, sessions, terminals and files. It needs no
Mori account, hosted relay, systemd, root access, or extra public port.

- Run Claude Code, Codex CLI and other supported coding agents locally or on a work server.
- Create a remote project by opening a server folder or creating a new folder in the browser.
- Connect another controller to the same server to discover and continue its Mori sessions.
- Keep containers with a shared home separate using an explicit stable server ID.
- Install alongside Kettu with independent application identity, profile, locks and icons.

Coding agents and their provider credentials belong to the selected work computer. Their own
sign-in is separate from the application; Mori never asks you to create an application account.

For the current Windows preview, use the installer produced in `dist/`. It bundles the Linux
x64 server package. Copy that installer to another Windows computer; Node.js is not needed on
controllers. Preview packages are unsigned. Build and package instructions are in
[CONTRIBUTING.md](./CONTRIBUTING.md).

A retained home preserves history when a container is replaced. Running processes cannot
survive container destruction. See the setup guide for server IDs and reconnect behavior.

## Origin and license

Mori is a modified fork of [Kettu](https://github.com/KettuAI/Kettu), an upstream project by
KettuAI and its contributors. It is an independent distribution, not an official Kettu release.
Original copyright and license notices are preserved. See [LICENSE](./LICENSE),
[LICENSE-EXCEPTION](./LICENSE-EXCEPTION), and bundled third-party notices. Mori's forest artwork
is original to this fork.

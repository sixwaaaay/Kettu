# Mori roadmap

[简体中文](./ROADMAP.zh-CN.md)

The current focus is a maintainable local and SSH coding workbench:

- Independent product identity and original artwork across the desktop and installers.
- Account-free setup with an explicit choice of local or remote work computer.
- Remote projects, agent configuration and session continuation on the selected server.
- Stable server namespaces for containers with shared homes and disposable runtime storage.
- Local build, render smoke and packaged GUI verification while Actions remain disabled.

Future work should be driven by reproducible use cases. Linux arm64 distribution and real
container integration coverage need a suitable build/test host. An independently adapted
browser extension would require its own packaging and identity; upstream extension packages
are not presented as Mori downloads. Automatic application/daemon updates stay disabled until
this fork has a distribution and signing process of its own.

Mori does not plan to require a hosted application account or relay service.

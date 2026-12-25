# Fork daemon packages

Place archives built from this checkout here before packaging the desktop application:

- `mori-daemon-linux-x64.tar.gz`
- `mori-daemon-linux-arm64.tar.gz`
- `mori-daemon-darwin-arm64.tar.gz` (optional)

The desktop uploads the matching local archive over SSH and verifies its SHA-256 before
installation. Archives are ignored by Git. `MORI_PACKAGES` overrides this directory.
See [the container guide](../../docs/ssh-containers.md) for build and deployment instructions.

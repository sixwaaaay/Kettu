# Mori workflow audit

This guide defines the independent fork's complete user journey. Internal protocol/type names
and old saved icon IDs remain compatible; they are not application branding. Upstream copyright
and third-party attribution remain visible in legal material.

| Stage                 | Expected behavior                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| Install / coexistence | Mori name and forest icon, independent profile, AppUserModelID, lock, links and uninstaller      |
| First launch          | Welcome, then SSH server (default) or this computer; no application-account choice or login      |
| Interrupted setup     | Previous sign-in step resumes at work-computer choice; failed local detection can be skipped     |
| Connect server        | Existing OpenSSH config or manual target, stable server ID, isolated per-container storage       |
| Configure agent       | Successful add opens that server's settings; agent setup remains scoped to it                    |
| Open project          | Browse that server's paths, open an existing folder or create a directory there                  |
| New session           | Composer shows work computer and project; scratch session is an explicit action                  |
| Continue elsewhere    | Controllers using the same server ID see that server's Mori projects and sessions                |
| Disconnect / offline  | Retry connection; project/session actions cannot run against an offline server                   |
| Container replacement | Reconnect starts a missing daemon; retained history loads, destroyed processes stay ended        |
| Settings / search     | No app-account or cloud-enabling page; local settings and optional upstream catalog are explicit |
| Help / reports        | Fork docs and issues, local report ZIP; no upstream contact, community or account prompts        |
| Agent and MCP sign-in | Provider/MCP authorization remains available, with Mori identity on local callback pages         |
| Browser               | Built-in and Chrome direct modes work; extension mode explains separate connector requirement    |
| Update                | App/daemon auto-update disabled; agent updates remain separate                                   |
| Uninstall             | Mori integration removed independently; user project files are not silently deleted              |

## Typical remote workflow

1. Connect the SSH server during setup, from the New session computer picker, or Settings >
   Computers > Add computer. Give each container a stable ID, reused by every controller.
2. On the server details page, configure that server's coding agent and provider credentials.
3. Open or create project, pick a server directory, then choose an agent/model in the composer.
4. Send a message. The agent and project run on the selected server. A second controller can
   connect to the same ID and continue the stored session.

Agent provider credentials, local SSH authentication and optional third-party MCP authorization
are separate from a Mori application account. Mori requires none of the latter.

## Verification boundaries

Render smoke covers the shell and settings in English and Chinese. Packaged GUI smoke exercises
both navigation layouts, first-run connection/cancellation, local setup, composer menus and all
settings sections. Additional isolated UI checks cover light/dark, small/large windows, remote
folder creation, project registration, scoped agent setup, scratch sessions and offline actions.

A fixture transport verifies UI routing and Linux paths, not a live SSH daemon. Full real Linux
container, macOS installer and Windows install/uninstall tests require their respective runtime
hosts. Do not infer those results from a successful Windows unpacked-app test.

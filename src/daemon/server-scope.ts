import { createHash } from 'node:crypto'
import { lstat, mkdir, readFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

export const SERVER_ID_ENV = 'KETTU_SERVER_ID'
export const SOCKET_ENV = 'KETTU_DAEMON_SOCKET'

export interface ServerScopeInput {
  home: string
  uid: number
  hostname: string
  env: NodeJS.ProcessEnv
}

/** Persistent identity belongs to a logical server; sockets belong to its current container. */
export function serverScope({ home, uid, hostname, env }: ServerScopeInput): {
  data: string
  socket: string
} {
  const explicit = env[SERVER_ID_ENV]
  if (explicit !== undefined && !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/.test(explicit)) {
    throw new Error(`${SERVER_ID_ENV} must be 1-128 letters, digits, dots, underscores or hyphens`)
  }
  const id = createHash('sha256')
    .update(explicit ?? hostname)
    .digest('hex')
    .slice(0, 24)
  return {
    data: path.posix.join(home, '.local/share/kettu/servers', id),
    socket: `/tmp/kettu-${uid}-${id}/control.sock`,
  }
}

/** A server-side bind mount may supply the ID when controllers use different SSH aliases. */
export async function configureServerScope(env: NodeJS.ProcessEnv = process.env): Promise<void> {
  if (env.KETTU_DAEMON_DATA && env[SERVER_ID_ENV] === undefined) return
  if (env[SERVER_ID_ENV] === undefined) {
    const configured = await readFile('/etc/kettu/server-id', 'utf8').catch((error: unknown) => {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
      throw error
    })
    if (configured !== null) env[SERVER_ID_ENV] = configured.trim()
  }
  const uid = process.getuid?.() ?? os.userInfo().uid
  const scope = serverScope({ home: os.homedir(), uid, hostname: os.hostname(), env })
  env.KETTU_DAEMON_DATA ??= scope.data
  env[SOCKET_ENV] ??= scope.socket
  const runtime = path.dirname(env[SOCKET_ENV]!)
  await mkdir(runtime, { mode: 0o700 }).catch((error: unknown) => {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
  })
  const info = await lstat(runtime)
  if (!info.isDirectory() || info.isSymbolicLink() || info.uid !== uid || info.mode & 0o077) {
    throw new Error(
      `The daemon runtime directory must be private and owned by this user: ${runtime}`,
    )
  }
}

import { spawn } from 'node:child_process'
import { open } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { privateFolder } from './key'

/** Node's detached POSIX spawn calls setsid; no shell, terminal or service manager stays attached. */
export async function startDetachedDaemon(data: string): Promise<void> {
  const logs = path.join(data, 'logs')
  await privateFolder(logs)
  const output = await open(path.join(logs, 'detached-output.log'), 'a', 0o600)
  try {
    const child = spawn(process.execPath, [process.argv[1]!, 'run'], {
      detached: true,
      stdio: ['ignore', output.fd, output.fd],
      env: process.env,
      cwd: os.homedir(),
      windowsHide: true,
    })
    await new Promise<void>((resolve, reject) => {
      child.once('error', reject)
      child.once('spawn', resolve)
    })
    child.unref()
  } finally {
    await output.close()
  }
}

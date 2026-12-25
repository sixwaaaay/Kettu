import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { access } from 'node:fs/promises'
import path from 'node:path'
import { quotePosix } from '../agent-host/quote'
import {
  INSTALL_TIMEOUT_MS,
  localArchiveInstallRun,
  parseTransferredArchive,
  pipeFileOverSsh,
  remotePackageFile,
  runSsh,
  SYSTEM_SSH,
  transferArchiveCommand,
  type SshRun,
  type SshSetupReport,
} from './ssh'
import type { SshAddress } from '@shared/remote/hosts'

export interface SshProvision {
  address: SshAddress
  version: string
  system: SshSetupReport['system']
  signal: AbortSignal
}

/** Only local fork builds are deployed. Downloading upstream would silently replace this fork. */
export async function provisionSshPackage(options: SshProvision): Promise<SshRun | null> {
  const fail = (message: string): SshRun => ({
    code: 1,
    stdout: '',
    stderr: message,
    problem: null,
  })
  const file = remotePackageFile(options.system)
  if (!file) return fail('No fork daemon package supports this SSH server.')
  const roots = process.env.KETTU_SSH_PACKAGES
    ? [process.env.KETTU_SSH_PACKAGES]
    : [
        ...(process.resourcesPath ? [path.join(process.resourcesPath, 'ssh-packages')] : []),
        path.resolve(__dirname, '../../resources/ssh-packages'),
      ]
  let archive: string | null = null
  for (const root of roots) {
    const candidate = path.join(root, file)
    if (
      await access(candidate).then(
        () => true,
        () => false,
      )
    ) {
      archive = candidate
      break
    }
  }
  if (!archive) {
    return fail(
      `Missing fork daemon package ${file} in ${roots.join(', ')}. Build it from this checkout with ` +
        'tools/daemon/package.mjs on the target platform, and place it in KETTU_SSH_PACKAGES.',
    )
  }
  if (options.signal.aborted) return null
  const digest = createHash('sha256')
  for await (const chunk of createReadStream(archive, { signal: options.signal }))
    digest.update(chunk)
  const hash = digest.digest('hex')
  const transfer = await pipeFileOverSsh(
    SYSTEM_SSH,
    options.address,
    transferArchiveCommand(file, hash),
    archive,
    { timeoutMs: INSTALL_TIMEOUT_MS, signal: options.signal },
  )
  if (!transfer || transfer.code !== 0 || transfer.problem) return transfer
  const remote = parseTransferredArchive(transfer.stdout)
  if (!remote) return fail('The server did not confirm the transferred daemon archive.')
  const cleanup = path.posix.dirname(remote)
  try {
    return await runSsh(
      SYSTEM_SSH,
      options.address,
      localArchiveInstallRun(options.version, `${hash}  ${file}\n`, remote, cleanup, {
        noService: true,
      }),
      { timeoutMs: INSTALL_TIMEOUT_MS, signal: options.signal },
    )
  } finally {
    await runSsh(SYSTEM_SSH, options.address, `rm -rf -- ${quotePosix(cleanup)}\n`, {
      timeoutMs: 10_000,
      signal: new AbortController().signal,
    }).catch(() => {})
  }
}

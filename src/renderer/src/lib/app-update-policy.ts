import type { FleetNodeSnapshot } from '@shared/fleet-updates'
import { APP_UPDATES_ENABLED } from '@shared/product'
import type { UpdateStatus } from '@shared/updates'

/** Drop stale or legacy app update offers while preserving the host's running version. */
export function appUpdateStatus(status: UpdateStatus): UpdateStatus {
  if (APP_UPDATES_ENABLED) return status
  return {
    current: status.current,
    mode: 'install',
    readOnly: false,
    dismissed: null,
    updatedFrom: null,
    restartWhenIdle: null,
    phase: 'off',
    state: { kind: 'off', reason: 'disabled' },
  }
}

/** Keep every host discoverable for harness updates without offering an application update. */
export function appUpdateNode(node: FleetNodeSnapshot): FleetNodeSnapshot {
  if (APP_UPDATES_ENABLED) return node
  return {
    ...node,
    status: node.status ? appUpdateStatus(node.status) : null,
    targetVersion: null,
    channel: 'unsupported',
    phase: 'skipped',
    progress: null,
    busySessions: 0,
    busyTerminals: 0,
    backgroundTerminals: 0,
    terminalDetails: [],
    systemdCgroupKill: false,
    unsavedFiles: 0,
    confirmation: null,
    hostConfirmation: null,
    restartStartedAt: null,
    restartTimedOut: false,
    error: null,
    logDetail: null,
    skipReason: 'disabled',
    manualCommand: null,
    canTrigger: false,
    inPrimaryList: false,
    inBatch: false,
    updatedFrom: null,
  }
}

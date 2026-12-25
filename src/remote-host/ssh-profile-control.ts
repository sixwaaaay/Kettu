import type { MainToRemoteHost } from '@shared/host-control'

/** The fork's process boundary accepts SSH transports and never enables cloud or LAN listeners. */
export function sshProfileMessage(message: MainToRemoteHost): MainToRemoteHost | null {
  if (!message || typeof message !== 'object') return null
  switch (message.type) {
    case 'remote-host:init':
      return {
        ...message,
        relay: undefined,
        push: undefined,
        account: null,
        discoverable: false,
        direct: undefined,
        webRoot: undefined,
      }
    case 'remote-host:serve':
      return {
        ...message,
        relayKey: undefined,
        direct: { ...message.direct, enabled: false, web: false },
      }
    case 'remote-host:direct':
      return { ...message, direct: { ...message.direct, enabled: false, web: false } }
    case 'remote-host:account':
      return { ...message, account: null }
    case 'remote-host:relay':
    case 'remote-host:token':
    case 'remote-host:discoverable':
    case 'remote-host:add-wsl-host':
    case 'remote-host:host-relay-route':
    case 'remote-host:relay-preference':
      return null
    default:
      return message
  }
}

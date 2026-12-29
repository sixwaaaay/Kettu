import type { SettingsFile } from '@shared/settings'

/** Enforced on load and mutation, including settings copied from the upstream application. */
export function applySshProfile(settings: SettingsFile): void {
  settings.cloud.enabled = false
  settings.remote.relay = false
  settings.remote.officialRelay = false
  settings.remote.communityRelay = false
  settings.remote.ownRelayEnabled = false
  settings.remote.ownRelay = null
  settings.remote.ownRelays = []
  settings.remote.relayOrder = []
  settings.remote.webhookRelayId = null
  settings.remote.relayRegions = null
  settings.remote.relayMode = 'priority'
  settings.remote.relayPreference = 'auto'
  settings.remote.discoverable = false
  settings.remote.autoUpdateSshDaemons = false
  settings.remote.direct.enabled = false
  settings.remote.direct.web = false
  settings.updates.automatic = 'off'
}

import { describe, expect, it } from 'vitest'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DEFAULT_SETTINGS } from '@shared/settings'
import { applySshProfile } from './ssh-profile'
import { SettingsStore } from './settings'

describe('SSH fork settings boundary', () => {
  it('enforces the deployment profile on stored settings and subsequent mutations', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mori-profile-'))
    let store: SettingsStore | undefined
    try {
      await writeFile(
        join(dir, 'settings.json'),
        JSON.stringify({
          version: 1,
          cloud: { enabled: true },
          remote: { relay: true, autoUpdateSshDaemons: true },
        }),
      )
      store = await SettingsStore.load(dir, applySshProfile)
      expect(store.get().cloud.enabled).toBe(false)
      expect(store.get().remote.relay).toBe(false)
      expect(store.get().remote.autoUpdateSshDaemons).toBe(false)
      store.update({
        cloud: { enabled: true },
        remote: { relay: true, autoUpdateSshDaemons: true },
      })
      expect(store.get().cloud.enabled).toBe(false)
      expect(store.get().remote.relay).toBe(false)
      expect(store.get().remote.autoUpdateSshDaemons).toBe(false)
      expect(store.get().remote.direct.enabled).toBe(false)
    } finally {
      await store?.flush()
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('disables saved cloud and relay routes, including self-hosted relays', () => {
    const settings = structuredClone(DEFAULT_SETTINGS)
    settings.cloud.enabled = true
    settings.remote.officialRelay = true
    settings.remote.communityRelay = true
    settings.remote.ownRelays = [
      { id: 'own', name: null, url: 'https://relay.example.com', pin: null, enabled: true },
    ]
    settings.remote.webhookRelayId = 'own'
    settings.remote.relayRegions = ['asia']
    applySshProfile(settings)
    expect(settings.cloud.enabled).toBe(false)
    expect(settings.remote.relay).toBe(false)
    expect(settings.remote.officialRelay).toBe(false)
    expect(settings.remote.communityRelay).toBe(false)
    expect(settings.remote.ownRelays).toEqual([])
    expect(settings.remote.webhookRelayId).toBeNull()
    expect(settings.remote.relayRegions).toBeNull()
    expect(settings.remote.discoverable).toBe(false)
  })
})

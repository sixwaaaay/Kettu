import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '@shared/settings'
import { applySshProfile } from './ssh-profile'

describe('SSH fork settings boundary', () => {
  it('disables saved cloud and relay routes, including self-hosted relays', () => {
    const settings = structuredClone(DEFAULT_SETTINGS)
    settings.cloud.enabled = true
    settings.remote.officialRelay = true
    settings.remote.communityRelay = true
    settings.remote.ownRelays = [
      { id: 'own', name: null, url: 'https://relay.example.com', pin: null, enabled: true },
    ]
    applySshProfile(settings)
    expect(settings.cloud.enabled).toBe(false)
    expect(settings.remote.relay).toBe(false)
    expect(settings.remote.officialRelay).toBe(false)
    expect(settings.remote.communityRelay).toBe(false)
    expect(settings.remote.ownRelays).toEqual([])
    expect(settings.remote.discoverable).toBe(false)
  })
})

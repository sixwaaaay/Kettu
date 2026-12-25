// Unit tests for daemon multi-relay CLI argument parsing and multi-own-relay NO_PROXY bypass (#5930).

import { describe, expect, it } from 'vitest'
import { RELAY_LINKS_ENV, RELAY_MODE_ENV } from '@shared/remote/own-relay'
import { applyProxy } from '../agent-host/shell-env'
import { HELP, parseCommand } from './args'
import { ownRelayBypassUrls } from './proxy'
import { buildProxyReport, formatProxyReport } from './proxy-cli'

describe('daemon multi-relay CLI argument parsing (#5930)', () => {
  it('rejects retired relay commands', () => {
    for (const args of [
      ['relay'],
      ['relay', 'list'],
      ['relay', 'use', 'https://relay.example#key=secret'],
      ['relay', 'add', 'https://relay.example#key=secret'],
      ['relay', 'mode', 'auto'],
      ['relay', 'mori'],
      ['relay', 'own', 'on'],
    ]) {
      expect(parseCommand(args).kind).toBe('usage')
    }
  })

  it('rejects missing or invalid relay arguments and keeps retired relay commands out of HELP', () => {
    expect(parseCommand(['relay', 'add']).kind).toBe('usage')
    expect(parseCommand(['relay', 'add', '--name']).kind).toBe('usage')
    expect(parseCommand(['relay', 'remove']).kind).toBe('usage')
    expect(parseCommand(['relay', 'enable']).kind).toBe('usage')
    expect(parseCommand(['relay', 'disable']).kind).toBe('usage')
    expect(parseCommand(['relay', 'order']).kind).toBe('usage')
    expect(parseCommand(['relay', 'mode', 'fastest']).kind).toBe('usage')
    expect(parseCommand(['relay', 'list', 'extra']).kind).toBe('usage')

    expect(HELP).not.toContain('relay list')
    expect(HELP).not.toContain('relay add <link>')
    expect(HELP).not.toContain('relay remove <id|url>')
    expect(HELP).not.toContain('relay order <targets...>')
    expect(HELP).not.toContain('relay mode <priority|auto>')
    expect(HELP).not.toContain(RELAY_LINKS_ENV)
    expect(HELP).not.toContain(RELAY_MODE_ENV)
  })
})

describe('multi-own-relay NO_PROXY bypass (#5930)', () => {
  it('merges all enabled own-relay hosts into NO_PROXY and ProxyReport while excluding disabled entries', () => {
    const urls = ownRelayBypassUrls({
      remote: {
        ownRelayEnabled: true,
        ownRelay: { url: 'https://a.internal:4443', pin: null },
        ownRelays: [
          { id: 'a', name: null, url: 'https://a.internal:4443', pin: null, enabled: true },
          { id: 'b', name: null, url: 'https://10.20.30.40:8443', pin: null, enabled: true },
          { id: 'c', name: null, url: 'https://disabled.internal', pin: null, enabled: false },
        ],
        relayOrder: ['own:b', 'official', 'own:a', 'own:c', 'community'],
      },
    })
    expect(urls).toEqual(['https://10.20.30.40:8443', 'https://a.internal:4443'])

    const env = applyProxy(
      { PATH: '/usr/bin' },
      { mode: 'custom', url: 'http://127.0.0.1:7890', noProxy: '.corp.local' },
      'linux',
      { ownRelayUrls: urls },
    )
    expect(env.NO_PROXY).toBe('.corp.local,localhost,127.0.0.1,::1,10.20.30.40,a.internal')

    const report = buildProxyReport(
      { mode: 'custom', url: 'http://127.0.0.1:7890', noProxy: '.corp.local' },
      { PATH: '/usr/bin' },
      urls,
      true,
      'linux',
    )
    expect(report.ownRelayHost).toBe('10.20.30.40')
    expect(report.ownRelayHosts).toEqual(['10.20.30.40', 'a.internal'])
    const text = formatProxyReport(report, 'status')
    expect(text).toContain('10.20.30.40, a.internal')
  })
})

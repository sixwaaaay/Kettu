import { describe, expect, it } from 'vitest'
import { sshProfileMessage } from './ssh-profile-control'

describe('SSH process transport boundary', () => {
  it('rejects relay activation and credentials regardless of saved settings', () => {
    expect(sshProfileMessage({ type: 'remote-host:token', token: 'access-token' })).toBeNull()
    expect(sshProfileMessage({ type: 'remote-host:relay', enabled: true })).toBeNull()
    expect(sshProfileMessage({ type: 'remote-host:discoverable', enabled: true })).toBeNull()
  })

  it('cannot expose a listener on a LAN interface', () => {
    const result = sshProfileMessage({
      type: 'remote-host:direct',
      direct: { enabled: true, web: true, port: 4567, addresses: [], listen: null },
    })
    expect(result).toMatchObject({ direct: { enabled: false, web: false } })
  })

  it('preserves SSH requests and the stable server identifier', () => {
    const request = {
      type: 'remote-host:add-ssh-host' as const,
      pairId: 1,
      address: { target: 'liuwei@pro6000x2', serverId: 'pro6000x2' },
      model: '',
    }
    expect(sshProfileMessage(request)).toEqual(request)
  })
})

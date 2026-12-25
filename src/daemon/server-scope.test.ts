import { describe, expect, it } from 'vitest'
import { serverScope } from './server-scope'

describe('server storage scope', () => {
  const input = { home: '/home/liuwei', uid: 1000, hostname: 'container-123', env: {} }

  it('isolates servers sharing the same home', () => {
    const a = serverScope({ ...input, env: { MORI_SERVER_ID: 'pro6000x2' } })
    const b = serverScope({ ...input, env: { MORI_SERVER_ID: 'l20x4' } })
    expect(a.data).not.toBe(b.data)
    expect(a.socket).not.toBe(b.socket)
    expect(a.socket.startsWith('/tmp/')).toBe(true)
    expect(a.data).toContain('/.local/share/mori/servers/')
    expect(a.socket).toMatch(/^\/tmp\/mori-1000-/)
  })

  it('keeps identity and history across replacement containers and controllers', () => {
    const env = { MORI_SERVER_ID: 'pro6000x2' }
    expect(serverScope({ ...input, env })).toEqual(
      serverScope({ ...input, env, hostname: 'container-456' }),
    )
  })

  it('rejects path traversal and malformed explicit identifiers', () => {
    for (const id of ['../other', '', 'a/b', 'with space', 'a\ncommand']) {
      expect(() => serverScope({ ...input, env: { MORI_SERVER_ID: id } })).toThrow()
    }
  })

  it('ignores the upstream application server ID', () => {
    expect(serverScope({ ...input, env: { KETTU_SERVER_ID: 'upstream' } })).toEqual(
      serverScope(input),
    )
  })
})

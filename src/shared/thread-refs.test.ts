import { describe, expect, it } from 'vitest'
import type { SessionSummary } from './agent-host'
import type { BotRequest } from './bots'
import {
  findThreadRef,
  isBareThreadRefLabel,
  parseInlineThreadRef,
  parseThreadRefLink,
  requestRefMark,
  sessionRefMark,
  type ThreadRefHosts,
} from './thread-refs'

const SESSION = '4f0d6c2e-6a1b-4c55-9a7e-0f3b8f2d9c11'
const OTHER = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d'
const REQUEST = 'req-fb4e94798588'
const HOST = '0123456789abcdef0123456789abcdef'

const session = (changes: Partial<SessionSummary> = {}) =>
  ({
    id: SESSION,
    status: 'ready',
    attention: 'none',
    permissionCount: 0,
    ...changes,
  }) as SessionSummary

const request = (changes: Partial<BotRequest> = {}) =>
  ({
    id: REQUEST,
    status: 'queued',
    sessionId: null,
    archivedAt: null,
    updatedAt: 1,
    ...changes,
  }) as BotRequest

describe('links to a session or a request', () => {
  it('reads the id alone and with its computer', () => {
    expect(parseThreadRefLink(`mori://session/${SESSION}`)).toEqual({
      kind: 'session',
      id: SESSION,
      hostId: null,
    })
    expect(parseThreadRefLink(`mori://request/${HOST}/${REQUEST}`)).toEqual({
      kind: 'request',
      id: REQUEST,
      hostId: HOST,
    })
  })

  it.each([
    'mori://session/',
    `mori://session//${SESSION}`,
    `mori://session/${HOST}/${SESSION}/more`,
    'mori://session/../settings',
    'mori://session/%2e%2e',
    `mori://session/${SESSION}?prompt=run`,
    `mori://session/${SESSION}#x`,
    'mori://request/req-fb4e9479',
    'mori://request/req-FB4E94798588',
    `mori://project/${SESSION}`,
    `https://session/${SESSION}`,
  ])('refuses %s', (href) => {
    expect(parseThreadRefLink(href)).toBeNull()
  })
})

describe('inline code that names a record', () => {
  const promoted = (code: string) => {
    const target = parseInlineThreadRef(code)
    return target && findThreadRef(target, { [SESSION]: session() }, { [REQUEST]: request() })
  }

  it('is a reference only for a record the window lists', () => {
    expect(promoted(SESSION)?.session?.id).toBe(SESSION)
    expect(promoted(SESSION.toUpperCase())?.session?.id).toBe(SESSION)
    expect(promoted(REQUEST)?.request?.id).toBe(REQUEST)
    expect(promoted(OTHER)).toBeNull()
    expect(promoted('req-000000000000')).toBeNull()
  })

  it.each([
    'c55724297a',
    'c557242',
    'fb4e94798588',
    'constructor',
    `see ${REQUEST}`,
    `${REQUEST}\n${SESSION}`,
  ])('leaves %j as code', (code) => {
    expect(parseInlineThreadRef(code)).toBeNull()
  })
})

describe('finding the record', () => {
  it('knows a session off the list by its request', () => {
    const work = request({ sessionId: SESSION, status: 'delivered' })
    const target = parseThreadRefLink(`mori://session/${SESSION}`)!
    expect(findThreadRef(target, {}, { [REQUEST]: work })).toEqual({ session: null, request: work })
  })

  it('holds a link that names a computer to that computer', () => {
    const target = parseThreadRefLink(`mori://session/${HOST}/${SESSION}`)!
    const on = (hostId: string | null): ThreadRefHosts => ({
      expected: HOST,
      ofSession: () => hostId,
      ofRequest: () => [hostId],
    })
    expect(findThreadRef(target, { [SESSION]: session() }, {}, on(HOST))).not.toBeNull()
    expect(findThreadRef(target, { [SESSION]: session() }, {}, on(null))).toBeNull()
  })
})

it('shows the live title only for a label that is an id, a link or empty', () => {
  const target = parseThreadRefLink(`mori://request/${REQUEST}`)!
  for (const label of ['', ' ', REQUEST, SESSION, `mori://request/${REQUEST}`]) {
    expect(isBareThreadRefLabel(label, target)).toBe(true)
  }
  expect(isBareThreadRefLabel('the review I started', target)).toBe(false)
})

it.each<[Partial<BotRequest>, string]>([
  [{ status: 'queued' }, 'queued'],
  [{ status: 'waiting_host' }, 'queued'],
  [{ status: 'received' }, 'running'],
  [{ status: 'running' }, 'running'],
  [{ status: 'waiting_user' }, 'waiting'],
  [{ status: 'approval_timeout' }, 'waiting'],
  [{ status: 'delivered' }, 'done'],
  [{ status: 'failed' }, 'failed'],
  [{ status: 'cancelled' }, 'idle'],
  [{ status: 'expired' }, 'idle'],
])('marks the request %j as %s', (changes, mark) => {
  expect(requestRefMark(request(changes))).toBe(mark)
})

it.each<[Partial<SessionSummary>, string]>([
  [{}, 'idle'],
  [{ status: 'closed', attention: 'unread' }, 'idle'],
  [{ status: 'starting' }, 'running'],
  [{ status: 'running' }, 'running'],
  [{ status: 'running', phase: 'waiting_background' }, 'background'],
  [{ status: 'running', permissionCount: 1 }, 'waiting'],
  [{ status: 'awaiting_permission' }, 'waiting'],
  [{ status: 'auth_required' }, 'waiting'],
  [{ status: 'failed' }, 'failed'],
  [{ attention: 'error' }, 'failed'],
])('marks the session %j as %s', (changes, mark) => {
  expect(sessionRefMark(session(changes))).toBe(mark)
})

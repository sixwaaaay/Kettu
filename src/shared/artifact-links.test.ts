import { describe, expect, it } from 'vitest'
import {
  artifactLink,
  headingSlug,
  parseArtifactLink,
  resolvePlace,
  slidePlace,
  type ArtifactPlace,
} from './artifact-links'

const ID = 'art_01J9Z3K4V5W6X7Y8Z9A0B1C2D3'

describe('links to a place in an artifact', () => {
  it.each<[ArtifactPlace | null, string]>([
    [null, `mori://artifact/${ID}`],
    [{ kind: 'page', id: 'canvas-2' }, `mori://artifact/${ID}/page/canvas-2`],
    [{ kind: 'frame', id: 'p_ab12' }, `mori://artifact/${ID}/frame/p_ab12`],
    [{ kind: 'file', path: 'pricing.html' }, `mori://artifact/${ID}/file/pricing.html`],
    [
      { kind: 'file', path: 'docs/价格 page.html' },
      `mori://artifact/${ID}/file/docs/%E4%BB%B7%E6%A0%BC%20page.html`,
    ],
    [{ kind: 'section', slug: 'risks' }, `mori://artifact/${ID}/section/risks`],
    [{ kind: 'page', id: '退款' }, `mori://artifact/${ID}/page/%E9%80%80%E6%AC%BE`],
    [
      { kind: 'node', page: 'refund', id: '检查' },
      `mori://artifact/${ID}/node/refund/%E6%A3%80%E6%9F%A5`,
    ],
    [{ kind: 'section', slug: '计划-a' }, `mori://artifact/${ID}/section/%E8%AE%A1%E5%88%92-a`],
    [slidePlace(3, 'The Road ahead'), `mori://artifact/${ID}/slide/3-the-road-ahead`],
    [slidePlace(4, null), `mori://artifact/${ID}/slide/4`],
    [
      { kind: 'section', slug: 'risks', paragraph: { number: 3, slug: 'ship-behind-the-flag' } },
      `mori://artifact/${ID}/section/risks/3-ship-behind-the-flag`,
    ],
    [
      { kind: 'section', slug: '计划', paragraph: { number: 12, slug: null } },
      `mori://artifact/${ID}/section/%E8%AE%A1%E5%88%92/12`,
    ],
  ])('read back as they were written: %j', (place, link) => {
    expect(artifactLink(ID, place)).toBe(link)
    expect(parseArtifactLink(link)).toEqual({ artifactId: ID, place })
  })

  it.each([
    'https://example.com',
    'mori://artifact/art_nope',
    `mori://artifact/${ID}/frame`,
    `mori://artifact/${ID}/frame/a/b`,
    `mori://artifact/${ID}/frame/%3Cb%3E`,
    `mori://artifact/${ID}/section/a%20b`,
    `mori://artifact/${ID}/section/%E0%A4`,
    `mori://artifact/${ID}/slide/0`,
    `mori://artifact/${ID}/node/refund`,
    `mori://artifact/${ID}/node/refund/%3Cb%3E`,
    `mori://artifact/${ID}/node/a%2Fb/c`,
    `mori://artifact/${ID}/node/refund/%E0%A4`,
    `mori://artifact/${ID}/slide/x`,
    `mori://artifact/${ID}/page/a/b`,
    `mori://artifact/${ID}/file`,
    `mori://artifact/${ID}/file/style.css`,
    `mori://artifact/${ID}/file/../secret.html`,
    `mori://artifact/${ID}/file/a//b.html`,
    `mori://artifact/${ID}/file/%E0%A4.html`,
    `mori://artifact/${ID}/section/risks/0`,
    `mori://artifact/${ID}/section/risks/x`,
    `mori://artifact/${ID}/section/risks/2-a%20b`,
    `mori://artifact/${ID}/section/risks/200000`,
    `mori://artifact/${ID}/section/a%20b/2`,
    `mori://artifact/${ID}/section/risks/2/3`,
  ])('refuse anything else: %s', (link) => {
    expect(parseArtifactLink(link)).toBeNull()
  })

  it('find their place again in a later version', () => {
    const outline = {
      pages: [{ id: 'canvas-1', name: 'Home' }],
      frames: [{ id: 'p1', name: 'Card' }],
      files: ['index.html', 'faq.html'],
      sections: [{ slug: 'risks', heading: 'Risks' }],
      slides: [
        { number: 1, title: 'Intro' },
        { number: 2, title: 'New' },
        { number: 3, title: 'The road ahead' },
      ],
    }
    expect(resolvePlace({ kind: 'frame', id: 'p1' }, outline)).toEqual({
      kind: 'frame',
      id: 'p1',
      name: 'Card',
    })
    expect(resolvePlace({ kind: 'frame', id: 'gone' }, outline)).toBeNull()
    expect(resolvePlace({ kind: 'page', id: 'canvas-1' }, outline)).toEqual({
      kind: 'page',
      id: 'canvas-1',
      name: 'Home',
    })
    expect(resolvePlace({ kind: 'file', path: 'faq.html' }, outline)).toEqual({
      kind: 'file',
      path: 'faq.html',
    })
    expect(resolvePlace({ kind: 'file', path: 'gone.html' }, outline)).toBeNull()
    expect(resolvePlace({ kind: 'section', slug: 'risks' }, outline)).toMatchObject({
      heading: 'Risks',
    })
    // A slide that moved is found by its title, one retitled by its number.
    expect(resolvePlace(slidePlace(2, 'The road ahead'), outline)).toMatchObject({ number: 3 })
    expect(resolvePlace(slidePlace(1, 'Old title'), outline)).toMatchObject({ number: 1 })
    expect(resolvePlace(slidePlace(9, null), outline)).toBeNull()
    expect(headingSlug('  ?! ')).toBe('section')
  })
})

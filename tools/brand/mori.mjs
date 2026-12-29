// Original Mori artwork. Legacy icon IDs are retained only for stored setting compatibility.

import { MORI_MARK_COLORS, MORI_MARK_PATHS, MORI_TRAY_OUTLINE } from '../../src/shared/mori-mark.ts'

export const APP_ICON_VARIANTS = [
  'kettu',
  'ink',
  'paper',
  'orange-flat',
  'ink-sheets',
  'paper-sheets',
  'origami-kettu',
  'origami-warm',
  'origami-orange',
  'origami-ink',
  'origami-paper',
  'origami-night',
  'origami-sage',
  'origami-indigo',
  'origami-rose',
  'curled-warm',
  'curled-night',
  'curled-snow',
  'curled-ink',
]

const PALETTES = {
  kettu: ['#173E35', '#245D4E', ...MORI_MARK_COLORS],
  ink: ['#1B2327', '#29363C', '#E8EFEA', '#FFFFFF', '#C6D5CE'],
  paper: ['#F6F2E7', '#EAE5D7', '#497461', '#234D3D', '#638F77'],
  'orange-flat': ['#9B4F27', '#B76730', '#F5CB86', '#FFF0C9', '#EAAF67'],
  'ink-sheets': ['#182924', '#2D4C40', '#83BDA0', '#E5F3E8', '#B7D8BF'],
  'paper-sheets': ['#E8ECE1', '#FAF9ED', '#6B8A72', '#315C42', '#94B098'],
  'origami-kettu': ['#143A31', '#21604D', '#69B894', '#D5F1DD', '#95D2AC'],
  'origami-warm': ['#EFE4CA', '#F7F0E1', '#AD7955', '#5F5842', '#CFAC7A'],
  'origami-orange': ['#87452E', '#B4663E', '#EFC28E', '#FFE9C6', '#DCA67B'],
  'origami-ink': ['#182422', '#283E36', '#9CB6A7', '#EEF4EA', '#BDD0BF'],
  'origami-paper': ['#E8E7DF', '#FAF9F2', '#8B9486', '#4B6250', '#ADB6A4'],
  'origami-night': ['#152830', '#28464D', '#74A6A7', '#D3E5E1', '#A1C2BD'],
  'origami-sage': ['#E4EFE1', '#F0F6E9', '#83A58B', '#426E55', '#A7C0A0'],
  'origami-indigo': ['#242C4D', '#3C4A72', '#91A7CA', '#E1E7F5', '#B6C6E4'],
  'origami-rose': ['#F0E1DF', '#F9EFEB', '#AE7B86', '#734F69', '#C9A0A8'],
  'curled-warm': ['#EFE5CF', '#FCF5E5', '#9A8560', '#425F49', '#BFA880'],
  'curled-night': ['#152D2C', '#284D44', '#78BBA5', '#DBF2E2', '#ABD5BC'],
  'curled-snow': ['#233A45', '#476573', '#B8D4D8', '#FFFFFF', '#DCE8E7'],
  'curled-ink': ['#EAE9DF', '#FAF8EF', '#7F8C80', '#2F4E40', '#ACB6A5'],
}

const shape = Object.values(MORI_MARK_PATHS)
const escape = (body, size = 1024, viewBox = '0 0 1024 1024') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${viewBox}">${body}</svg>\n`

/** A source SVG filename independent of the legacy default setting ID. */
export function iconAssetName(variant) {
  return variant === 'kettu'
    ? 'mori-icon.svg'
    : `mori-icon-${variant.replace('origami-kettu', 'faceted')}.svg`
}

/** The grove's silhouettes, with optional quiet folded-light facets. */
function mark(colors, faceted = false, outline = false) {
  const edge = outline
    ? ` stroke="${MORI_TRAY_OUTLINE}" stroke-width="22" stroke-linejoin="round" paint-order="stroke"`
    : ''
  const paths = shape.map((d, i) => `<path d="${d}" fill="${colors[i]}"${edge}/>`).join('')
  if (!faceted) return paths
  const light = [
    'M284 348 L284 624 H186 Q166 624 174 604 L274 356 Q279 346 284 348 Z',
    'M512 216 V624 H406 Q386 624 394 604 L502 224 Q507 214 512 216 Z',
    'M740 348 V624 H642 Q622 624 630 604 L730 356 Q735 346 740 348 Z',
  ]
  return paths + light.map((d) => `<path d="${d}" fill="#FFF" opacity=".12"/>`).join('')
}

/** App artwork on a 1024-unit canvas; layers also serve Apple's Icon Composer source. */
export function appIconSvg(variant = 'kettu', framing = 'tile') {
  const palette = PALETTES[variant]
  if (!palette) throw new Error(`Unknown Mori icon: ${variant}`)
  if (!['tile', 'square', 'background', 'mark'].includes(framing))
    throw new Error(`Unknown framing: ${framing}`)
  const [ground, glow, ...colors] = palette
  const tile = framing === 'tile'
  const inset = tile ? 32 : 0
  const side = 1024 - inset * 2
  const crest = variant.startsWith('curled-')
  const gradient = variant !== 'orange-flat'
  const background = `<rect x="${inset}" y="${inset}" width="${side}" height="${side}" rx="${tile ? 218 : 0}" fill="${gradient ? 'url(#ground)' : ground}"/>`
  const ring = crest
    ? `<circle cx="512" cy="512" r="344" fill="none" stroke="${colors[1]}" stroke-width="14" opacity=".4"/>`
    : ''
  const art = mark(colors, variant.startsWith('origami-'))
  return escape(
    `<defs><linearGradient id="ground" x1=".9" y1="1" x2=".1" y2="0"><stop stop-color="${ground}"/><stop offset="1" stop-color="${glow}"/></linearGradient></defs>` +
      (framing !== 'mark' ? background : '') +
      (framing !== 'background'
        ? ring + (crest ? `<g transform="translate(72 72) scale(.86)">${art}</g>` : art)
        : ''),
  )
}

/** Decorative transparent grove, with enough contrast against light and dark theme surfaces. */
export function markSvg() {
  return escape(mark(['#418B70', '#78B599', '#A4CDB1']))
}

export const GLYPH_CANVAS = 18

function trayGeometry(framing, size) {
  const sides = { tray: 16, menubar: 18, 'linux-tray': 20 }
  const side = sides[framing]
  if (!side) throw new Error(`Unknown tray framing: ${framing}`)
  return { size: size ?? side, side, margin: (18 - side) / 2 }
}

/** Flat silhouettes remain legible at 16 pixels and tint cleanly on system bars. */
export function trayGlyphSvg(framing = 'menubar', { size, color = '#000' } = {}) {
  const g = trayGeometry(framing, size)
  const body = shape.map((d) => `<path d="${d}" fill="${color}"/>`).join('')
  return escape(
    `<g transform="translate(9 9) scale(.024) translate(-512 -502)">${body}</g>`,
    g.size,
    `${g.margin} ${g.margin} ${g.side} ${g.side}`,
  )
}

/** The system bar mark uses a darker edge and light center to hold against different grounds. */
export function trayBrandGlyphSvg(framing = 'menubar', { size } = {}) {
  const g = trayGeometry(framing, size)
  return escape(
    `<g transform="translate(9 9) scale(.024) translate(-512 -502)">${mark(MORI_MARK_COLORS, false, true)}</g>`,
    g.size,
    `${g.margin} ${g.margin} ${g.side} ${g.side}`,
  )
}

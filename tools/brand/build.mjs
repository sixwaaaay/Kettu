// Builds all Mori app, tray, web and installer artwork from the original vector source.
// Run: node node_modules/electron/cli.js tools/brand/build.mjs

import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { app, BrowserWindow } from 'electron'
import { lockupGeometry, WORDMARK } from '../../src/shared/brand.ts'
import { DMG_LAYOUT } from './dmg-layout.mjs'
import {
  APP_ICON_VARIANTS,
  appIconSvg,
  GLYPH_CANVAS,
  iconAssetName,
  markSvg,
  trayBrandGlyphSvg,
  trayGlyphSvg,
} from './mori.mjs'

const root = resolve(import.meta.dirname, '../..')
const renderer = join(root, 'src/renderer/src/assets')
const build = join(root, 'build')
const windowsSizes = [16, 24, 32, 48, 64, 128, 256]
const bodyOf = (source) => source.slice(source.indexOf('>') + 1, source.lastIndexOf('</svg>'))
const svg = (width, height, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`

function lockup(color) {
  const g = lockupGeometry('horizontal')
  const { icon, text } = g
  return svg(
    g.width,
    g.height,
    `<svg x="${icon.x}" y="${icon.y}" width="${icon.size}" height="${icon.size}" viewBox="0 0 1024 1024">${bodyOf(appIconSvg())}</svg>` +
      `<path fill="${color}" transform="translate(${text.x} ${text.y})" d="${WORDMARK.path}"/>`,
  )
}

function platformIcon(size, variant = 'kettu', linux = false) {
  const padding = linux ? size * 0.08 : 0
  return svg(
    size,
    size,
    `<svg x="${padding}" y="${padding}" width="${size - 2 * padding}" height="${size - 2 * padding}" viewBox="32 32 960 960">${bodyOf(appIconSvg(variant))}</svg>`,
  )
}

/** Installer art has no upstream illustrations, mascot or network assets. */
function dmgBackground(scale, firstLaunch) {
  const { width, height } = DMG_LAYOUT
  const guide = firstLaunch
    ? `<text x="320" y="326" text-anchor="middle" fill="#466454" font-family="sans-serif" font-size="11">First launch: System Settings > Privacy &amp; Security > Open Anyway</text>`
    : ''
  return svg(
    width * scale,
    height * scale,
    `<g transform="scale(${scale})"><defs><linearGradient id="paper" x2="1" y2="1"><stop stop-color="#EFF4EA"/><stop offset="1" stop-color="#DDEBDF"/></linearGradient></defs>` +
      `<rect width="${width}" height="${height}" fill="url(#paper)"/>` +
      `<path d="M0 304 L112 210 L238 304 L398 148 L640 322 V420 H0Z" fill="#C4D9C7" opacity=".4"/>` +
      `<text x="320" y="62" text-anchor="middle" fill="#244D3D" font-family="sans-serif" font-size="25" font-weight="600">Mori</text>` +
      `<path d="M268 188 H367 M354 175 L367 188 L354 201" fill="none" stroke="#426E55" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
      guide +
      '</g>',
  )
}

let window
async function render(markup, width, height) {
  window.setContentSize(width, height)
  const html = `<!doctype html><html><body style="margin:0;background:transparent;overflow:hidden">${markup}</body></html>`
  await window.loadURL(`data:text/html;base64,${Buffer.from(html).toString('base64')}`)
  await window.webContents.executeJavaScript(
    'new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))',
  )
  const result = await window.webContents.capturePage({ x: 0, y: 0, width, height })
  const actual = result.getSize()
  if (actual.width !== width || actual.height !== height)
    throw new Error(`Captured ${actual.width}x${actual.height}, expected ${width}x${height}`)
  return result.toPNG()
}

/** Windows accepts PNG entries in an ICO from Vista onward. */
function ico(pngs) {
  const header = Buffer.alloc(6 + 16 * pngs.length)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(pngs.length, 4)
  let offset = header.length
  pngs.forEach(({ size, data }, i) => {
    const entry = 6 + 16 * i
    header.writeUInt8(size >= 256 ? 0 : size, entry)
    header.writeUInt8(size >= 256 ? 0 : size, entry + 1)
    header.writeUInt16LE(1, entry + 4)
    header.writeUInt16LE(32, entry + 6)
    header.writeUInt32LE(data.length, entry + 8)
    header.writeUInt32LE(offset, entry + 12)
    offset += data.length
  })
  return Buffer.concat([header, ...pngs.map((item) => item.data)])
}

async function writeIco(file, makeSvg, sizes = windowsSizes) {
  const entries = []
  for (const size of sizes) entries.push({ size, data: await render(makeSvg(size), size, size) })
  writeFileSync(file, ico(entries))
}

async function main() {
  window = new BrowserWindow({
    show: false,
    transparent: true,
    frame: false,
    useContentSize: true,
    webPreferences: {
      offscreen: true,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })
  const appIcons = join(root, 'resources/app-icons')
  const tray = join(root, 'resources/tray')
  const apple = join(build, 'icon.icon')
  const webIcons = join(root, 'src/renderer/web/public/icons')
  for (const folder of [appIcons, tray, join(apple, 'Assets'), join(build, 'icons'), webIcons])
    mkdirSync(folder, { recursive: true })

  writeFileSync(join(root, 'assets/lockup-horizontal.svg'), lockup('#183B2F'))
  writeFileSync(join(root, 'assets/lockup-horizontal-dark.svg'), lockup('#EAF5EA'))
  writeFileSync(join(renderer, 'mori-mark.svg'), markSvg())
  for (const variant of APP_ICON_VARIANTS) {
    writeFileSync(join(renderer, iconAssetName(variant)), appIconSvg(variant))
    writeFileSync(
      join(appIcons, `${variant}.png`),
      await render(platformIcon(512, variant), 512, 512),
    )
    await writeIco(join(appIcons, `${variant}.ico`), (size) => platformIcon(size, variant))
  }

  writeFileSync(
    join(build, 'icon.png'),
    await render(platformIcon(1024, 'kettu', true), 1024, 1024),
  )
  await writeIco(join(build, 'icon.ico'), (size) => platformIcon(size))
  for (const size of [16, 24, 32, 48, 64, 128, 256, 512])
    writeFileSync(
      join(build, 'icons', `${size}x${size}.png`),
      await render(platformIcon(size, 'kettu', true), size, size),
    )
  for (const part of ['mark', 'background'])
    writeFileSync(
      join(apple, 'Assets', `${part}.png`),
      await render(appIconSvg('kettu', part), 1024, 1024),
    )
  const oldAppleLayer = join(apple, 'Assets', 'fox.png')
  if (existsSync(oldAppleLayer)) unlinkSync(oldAppleLayer)
  writeFileSync(
    join(apple, 'icon.json'),
    JSON.stringify(
      {
        groups: ['mark', 'background'].map((name) => ({
          layers: [{ glass: false, 'image-name': `${name}.png`, name }],
          shadow: { kind: 'none', opacity: 0.5 },
        })),
        'supported-platforms': { squares: 'shared' },
      },
      null,
      2,
    ) + '\n',
  )

  await writeIco(join(renderer, 'mori-favicon.ico'), (size) => platformIcon(size), [16, 32, 48])
  writeFileSync(
    join(renderer, 'mori-apple-touch-icon.png'),
    await render(platformIcon(180), 180, 180),
  )
  for (const size of [192, 512]) {
    writeFileSync(join(webIcons, `icon-${size}.png`), await render(platformIcon(size), size, size))
    writeFileSync(
      join(webIcons, `icon-maskable-${size}.png`),
      await render(
        svg(
          size,
          size,
          `<svg width="${size}" height="${size}" viewBox="0 0 1024 1024">${bodyOf(appIconSvg('kettu', 'square'))}</svg>`,
        ),
        size,
        size,
      ),
    )
  }

  for (const [scale, suffix] of [
    [1, ''],
    [2, '@2x'],
  ]) {
    const size = GLYPH_CANVAS * scale
    for (const [kind, draw] of [
      ['', trayGlyphSvg],
      ['-brand', trayBrandGlyphSvg],
    ])
      writeFileSync(
        join(tray, `tray-menubar${kind}${suffix}.png`),
        await render(draw('menubar', { size }), size, size),
      )
  }
  for (const [size, suffix] of [
    [16, ''],
    [32, '@2x'],
    [48, '@3x'],
  ])
    writeFileSync(
      join(tray, `tray-mask${suffix}.png`),
      await render(trayGlyphSvg('tray', { size, color: '#fff' }), size, size),
    )
  for (const [name, color] of [
    ['brand', null],
    ['black', '#000'],
    ['white', '#fff'],
  ]) {
    const draw = (framing, size) =>
      color ? trayGlyphSvg(framing, { size, color }) : trayBrandGlyphSvg(framing, { size })
    await writeIco(
      join(tray, `tray-${name}.ico`),
      (size) => draw('tray', size),
      [16, 20, 24, 32, 40, 48],
    )
    for (const [size, suffix] of [
      [24, ''],
      [48, '@2x'],
    ])
      writeFileSync(
        join(tray, `tray-${name}${suffix}.png`),
        await render(draw('linux-tray', size), size, size),
      )
  }
  for (const [name, firstLaunch] of [
    ['dmg-background', true],
    ['dmg-background-signed', false],
  ])
    for (const scale of [1, 2]) {
      const { width, height } = DMG_LAYOUT
      writeFileSync(
        join(build, `${name}${scale === 1 ? '' : '@2x'}.png`),
        await render(dmgBackground(scale, firstLaunch), width * scale, height * scale),
      )
    }
  console.log(
    `Generated Mori artwork for ${APP_ICON_VARIANTS.length} app styles, all tray styles, web and installers.`,
  )
}

app.setPath('userData', join(root, 'out/brand-profile'))
app.commandLine.appendSwitch('force-device-scale-factor', '1')
app.dock?.hide()
app
  .whenReady()
  .then(main)
  .then(
    () => app.exit(0),
    (error) => {
      console.error(error)
      app.exit(1)
    },
  )

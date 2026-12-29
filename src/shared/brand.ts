// Original Mori wordmark geometry; shared by the renderer and artwork generator.

export const WORDMARK = {
  path: 'M0 0V-72H14L36-30L58-72H72V0H58V-47L42-10H30L14-47V0Z M112-54C150-54 150 1 112 1C74 1 74-54 112-54Z M112-42C92-42 92-11 112-11C132-11 132-42 112-42Z M157 0V-52H170V-44C177-55 189-56 199-51L194-39C182-45 170-38 170-24V0Z M209 0V-52H223V0Z M224-67C224-56 208-56 208-67C208-78 224-78 224-67Z',
  advance: 231,
  ascent: 80,
  descent: 20,
}

const FONT_SIZE = 100

export type LockupLayout = 'horizontal' | 'vertical'

export interface LockupGeometry {
  width: number
  height: number
  /** The icon's square canvas, transparent margin included, placed in the lockup. */
  icon: { x: number; y: number; size: number }
  /** Where the wordmark's origin, its baseline at the left edge, sits. */
  text: { x: number; y: number }
}

// The wordmark sits in a line box one font size tall, as text with a line height of 1 does.
function baselineInLineBox(top: number): number {
  const content = WORDMARK.ascent + WORDMARK.descent
  return top + (FONT_SIZE - content) / 2 + WORDMARK.ascent
}

/**
 * The fixed lockups at a font size of 100. Horizontal: the icon is 1.6 font sizes square, 0.4 from
 * the wordmark, both centred vertically. Vertical: 3 square, 0.5 above the wordmark.
 */
export function lockupGeometry(layout: LockupLayout): LockupGeometry {
  if (layout === 'horizontal') {
    const size = 1.6 * FONT_SIZE
    const height = Math.max(size, FONT_SIZE)
    const textX = size + 0.4 * FONT_SIZE
    return {
      width: textX + WORDMARK.advance,
      height,
      icon: { x: 0, y: (height - size) / 2, size },
      text: { x: textX, y: baselineInLineBox((height - FONT_SIZE) / 2) },
    }
  }
  const size = 3 * FONT_SIZE
  const width = Math.max(size, WORDMARK.advance)
  const textTop = size + 0.5 * FONT_SIZE
  return {
    width,
    height: textTop + FONT_SIZE,
    icon: { x: (width - size) / 2, y: 0, size },
    text: { x: (width - WORDMARK.advance) / 2, y: baselineInLineBox(textTop) },
  }
}

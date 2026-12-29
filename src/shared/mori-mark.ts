// Original Mori grove geometry, shared by app artwork, tray previews and local sign-in pages.

export const MORI_MARK_PATHS = {
  left: 'M274 356 Q284 338 294 356 L394 604 Q402 624 382 624 H322 V752 Q322 768 306 768 H262 Q246 768 246 752 V624 H186 Q166 624 174 604 Z',
  center:
    'M502 224 Q512 204 522 224 L630 604 Q638 624 618 624 H550 V768 Q550 784 534 784 H490 Q474 784 474 768 V624 H406 Q386 624 394 604 Z',
  right:
    'M730 356 Q740 338 750 356 L850 604 Q858 624 838 624 H778 V752 Q778 768 762 768 H718 Q702 768 702 752 V624 H642 Q622 624 630 604 Z',
} as const

export const MORI_MARK_COLORS = ['#58B89B', '#C6EAD6', '#8CD2B4'] as const
export const MORI_TRAY_OUTLINE = '#173E35'

/** Fits the 1024-unit grove to the 18-unit tray preview canvas. */
export const MORI_TRAY_TRANSFORM = 'translate(9 9) scale(0.024) translate(-512 -502)'

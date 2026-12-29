# Mori artwork

Mori uses an original three-tree grove and a geometric wordmark. The grove represents separate
work servers in one workspace. It replaces the upstream fox artwork in the application,
installers, system tray, launch screen, web client and documentation lockups.

The vector geometry lives in `src/shared/mori-mark.ts` and `src/shared/brand.ts`.
`mori.mjs` defines the app palettes, faceted treatment, crest treatment and tray framing.
Generated SVG files are previews for the renderer; the same geometry supplies the raster files.

Regenerate the full asset set from the repository root:

```powershell
node node_modules/electron/cli.js tools/brand/build.mjs
```

The command uses a hidden Chromium window in an isolated profile under `out/brand-profile`.
It writes the Windows multi-resolution ICO files, Linux icon sizes, macOS Icon Composer layers,
selectable app icons, monochrome and color tray images, web/PWA icons, favicons, README lockups
and macOS installer backgrounds. It needs the repository's Electron dependency, with no extra
graphics package or downloaded art.

The default art uses a deep forest tile and mint grove. Alternate palettes preserve the same
silhouette. Faceted variants add a quiet lighting plane; crest variants add a circular border.
The color tray mark adds a dark edge so the light center remains visible on light system bars.
Monochrome tray shapes stay opaque for clean system tinting.

Stored icon selection IDs and runtime resource filenames retain their legacy values for
compatibility with existing Mori settings. These keys do not select upstream artwork: all
nineteen selections render the new Mori grove. Product labels use Mori names.

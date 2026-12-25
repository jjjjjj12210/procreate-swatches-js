# procreate-swatches-js

Zero-dependency JavaScript / TypeScript library to generate **Procreate 5+ `.swatches` color palettes** from HEX codes, CSS `rgb()`/`rgba()`, or Coolors URLs — works in both **Node.js (18+)** and **browsers**.

👉 **Live online tool (no install, photo color extractor + eyedropper):** [Brusher Procreate Color Palette Generator](https://www.brusher.art/tools/palette-generator/)

## Features

- **Zero dependencies:** built-in CRC32 & stored ZIP encoder — nothing to bundle, works in browsers, Cloudflare Workers, Deno, Bun and Node.js.
- **Exact Procreate 5+ schema:** strict HSB/HSV conversion (not HSL), sRGB color profile (`sRGB IEC61966-2.1`), 30-slot `3×10` grid.
- **Spacer slot support:** pass `null` at any index to keep empty visual dividers between color groups inside Procreate.
- **Smart parser:** paste Coolors URLs, CSS variables, `rgb()`/`rgba()`, or HEX lists and extract up to 30 unique colors in order.

## Install

```bash
npm install procreate-swatches-js
```

## Quick Start (Node.js)

```js
import { writeFileSync } from "node:fs";
import { parseColors, buildSwatchesZip, slugifyFilename } from "procreate-swatches-js";

const colors = parseColors(
  "https://coolors.co/palette/264653-2a9d8f-e9c46a-f4a261-e76f51"
);

// Preserve an empty spacer slot at index 5
const slots = [...colors, null, "#FAF3DD", "#C8D5B9"];

const bytes = buildSwatchesZip("Warm Coast", slots);
writeFileSync(slugifyFilename("Warm Coast"), bytes);
// -> warm-coast.swatches (AirDrop or tap in iPad Files to import into Procreate)
```

## Browser Download

```js
import { buildSwatchesZip, slugifyFilename } from "procreate-swatches-js";

const bytes = buildSwatchesZip("Portrait Skin Tones", ["#F7D9C4", "#E2B193", "#B97D5B", "#7E4B32"]);
const blob = new Blob([bytes], { type: "application/octet-stream" });
const url = URL.createObjectURL(blob);

const a = document.createElement("a");
a.href = url;
a.download = slugifyFilename("Portrait Skin Tones");
a.click();
```

## API

- `parseColors(text: string): string[]` — extracts up to 30 unique `#RRGGBB` colors from Coolors URLs, `rgb()`/`rgba()`, `#RGB`, `#RRGGBB`, or bare 6-digit hex strings.
- `buildSwatchesObject(name: string, slots: Array<string | null>)` — returns the exact `Swatches.json` payload expected by Procreate 5+.
- `buildSwatchesZip(name: string, slots: Array<string | null>): Uint8Array` — returns a ready-to-import `.swatches` archive.
- `sortColorsByHue(slots)` / `sortColorsByLightness(slots)` — perceptual sorting helpers.
- `normalizeHex(input)`, `hexToRgb(hex)`, `rgbToHex(r, g, b)`, `rgbToHsb(r, g, b)`, `slugifyFilename(name)`.

## Free In-Browser Procreate Tools by Brusher

This library powers the palette generator at **[Brusher](https://www.brusher.art/)**. Check out our other 100% client-side, no-upload tools for digital artists:

- [Procreate Color Palette Generator (.swatches)](https://www.brusher.art/tools/palette-generator/)
- [Procreate Canvas Size, DPI & Layer Limit Calculator](https://www.brusher.art/tools/canvas-size-calculator/)
- [Procreate Layer Limit Calculator by iPad Model](https://www.brusher.art/tools/procreate-layer-limit-calculator/)
- [Procreate DPI & Print Size Calculator (300 DPI + Bleed)](https://www.brusher.art/tools/procreate-dpi-print-calculator/)
- [Procreate Canvas Sizes for Instagram, TikTok & Webtoon](https://www.brusher.art/tools/procreate-canvas-size-social-webtoon/)
- [Procreate .brushset Viewer & Contact Sheet Maker](https://www.brusher.art/tools/brushset-viewer/)
- [Procreate .brushset to Photoshop / Clip Studio .abr Converter](https://www.brusher.art/tools/brushset-to-abr/)
- [Procreate Stamp Brush Maker (image → .brush)](https://www.brusher.art/tools/stamp-brush-maker/)

## License

MIT © Brusher Studio

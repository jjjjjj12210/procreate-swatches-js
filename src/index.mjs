/**
 * procreate-swatches — zero-dependency Procreate 5+ `.swatches` palette builder & parser.
 * Built and maintained by Brusher Studio (https://www.brusher.art/tools/palette-generator/).
 */

const SRGB_PROFILE_B64 = "KzqhZFd5qeY0dE+vmwHpECsMm4j9bezteTTfhrlJr34=";
export const MAX_SWATCHES = 30;

const LOC_SIG = 0x04034b50;
const CEN_SIG = 0x02014b50;
const EOCD_SIG = 0x06054b50;
const DOS_TIME = 0;
const DOS_DATE = 0x0021;

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(data) {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function zipStored(files) {
  const enc = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;

  for (const f of files) {
    const name = enc.encode(f.name);
    const crc = crc32(f.data);

    const local = new Uint8Array(30 + name.length);
    const ldv = new DataView(local.buffer);
    ldv.setUint32(0, LOC_SIG, true);
    ldv.setUint16(4, 20, true);
    ldv.setUint16(6, 0, true);
    ldv.setUint16(8, 0, true);
    ldv.setUint16(10, DOS_TIME, true);
    ldv.setUint16(12, DOS_DATE, true);
    ldv.setUint32(14, crc, true);
    ldv.setUint32(18, f.data.length, true);
    ldv.setUint32(22, f.data.length, true);
    ldv.setUint16(26, name.length, true);
    ldv.setUint16(28, 0, true);
    local.set(name, 30);
    parts.push(local, f.data);

    const cen = new Uint8Array(46 + name.length);
    const cdv = new DataView(cen.buffer);
    cdv.setUint32(0, CEN_SIG, true);
    cdv.setUint16(4, 20, true);
    cdv.setUint16(6, 20, true);
    cdv.setUint16(8, 0, true);
    cdv.setUint16(10, 0, true);
    cdv.setUint16(12, DOS_TIME, true);
    cdv.setUint16(14, DOS_DATE, true);
    cdv.setUint32(16, crc, true);
    cdv.setUint32(20, f.data.length, true);
    cdv.setUint32(24, f.data.length, true);
    cdv.setUint16(28, name.length, true);
    cdv.setUint16(30, 0, true);
    cdv.setUint16(32, 0, true);
    cdv.setUint16(34, 0, true);
    cdv.setUint16(36, 0, true);
    cdv.setUint32(38, 0, true);
    cdv.setUint32(42, offset, true);
    cen.set(name, 46);
    central.push(cen);

    offset += local.length + f.data.length;
  }

  const cdSize = central.reduce((s, c) => s + c.length, 0);
  const eocd = new Uint8Array(22);
  const edv = new DataView(eocd.buffer);
  edv.setUint32(0, EOCD_SIG, true);
  edv.setUint16(4, 0, true);
  edv.setUint16(6, 0, true);
  edv.setUint16(8, files.length, true);
  edv.setUint16(10, files.length, true);
  edv.setUint32(12, cdSize, true);
  edv.setUint32(16, offset, true);
  edv.setUint16(20, 0, true);

  const all = [...parts, ...central, eocd];
  const out = new Uint8Array(all.reduce((s, p) => s + p.length, 0));
  let p = 0;
  for (const chunk of all) {
    out.set(chunk, p);
    p += chunk.length;
  }
  return out;
}

export function normalizeHex(input) {
  const s = String(input || "").trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(s)) {
    return "#" + s.split("").map((c) => c + c).join("").toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(s)) {
    return "#" + s.toUpperCase();
  }
  return null;
}

export function hexToRgb(hex) {
  const n = normalizeHex(hex) ?? "#000000";
  return [
    parseInt(n.slice(1, 3), 16) / 255,
    parseInt(n.slice(3, 5), 16) / 255,
    parseInt(n.slice(5, 7), 16) / 255,
  ];
}

export function rgbToHex(r, g, b) {
  const toByte = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`.toUpperCase();
}

/** Strict HSB/HSV conversion expected by Procreate (NOT HSL). */
export function rgbToHsb(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

function round5(v) {
  return Math.round(v * 100000) / 100000;
}

/** Extract up to 30 unique #RRGGBB colors from Coolors URLs, CSS rgb/rgba, or HEX text. */
export function parseColors(text) {
  const src = String(text || "");
  const hits = [];
  let m;

  const coolorsRe = /coolors\.co\/(?:palette\/)?([0-9a-fA-F]{6}(?:-[0-9a-fA-F]{6})+)/gi;
  while ((m = coolorsRe.exec(src)) !== null) {
    const base = m.index;
    m[1].split("-").forEach((part, offset) => {
      const hex = normalizeHex(part);
      if (hex) hits.push({ idx: base + offset, hex });
    });
  }

  const rgbRe = /rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})(?:\s*[,/]\s*[\d.%]+)?\s*\)/gi;
  while ((m = rgbRe.exec(src)) !== null) {
    const r = Number(m[1]), g = Number(m[2]), b = Number(m[3]);
    if (r <= 255 && g <= 255 && b <= 255) {
      hits.push({ idx: m.index, hex: rgbToHex(r, g, b) });
    }
  }

  const hashRe = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
  while ((m = hashRe.exec(src)) !== null) {
    const hex = normalizeHex(m[1]);
    if (hex) hits.push({ idx: m.index, hex });
  }

  if (hits.length === 0) {
    const bareRe = /\b([0-9a-fA-F]{6})\b/g;
    while ((m = bareRe.exec(src)) !== null) {
      const hex = normalizeHex(m[1]);
      if (hex) hits.push({ idx: m.index, hex });
    }
  }

  hits.sort((a, b) => a.idx - b.idx);
  const seen = new Set();
  const out = [];
  for (const h of hits) {
    if (seen.has(h.hex)) continue;
    seen.add(h.hex);
    out.push(h.hex);
    if (out.length >= MAX_SWATCHES) break;
  }
  return out;
}

export function sortColorsByHue(slots) {
  const colors = slots.filter(Boolean);
  return [...colors].sort((a, b) => {
    const [ha, sa, va] = rgbToHsb(...hexToRgb(a));
    const [hb, sb, vb] = rgbToHsb(...hexToRgb(b));
    const aNeutral = sa < 0.08 ? 1 : 0;
    const bNeutral = sb < 0.08 ? 1 : 0;
    if (aNeutral !== bNeutral) return aNeutral - bNeutral;
    if (aNeutral) return vb - va;
    return ha - hb || vb - va;
  });
}

export function sortColorsByLightness(slots) {
  const colors = slots.filter(Boolean);
  const lum = (hex) => {
    const [r, g, b] = hexToRgb(hex);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  return [...colors].sort((a, b) => lum(b) - lum(a));
}

/**
 * Build a Procreate 5+ Swatches.json object with exactly 30 slots.
 * Explicit `null` spacer slots are preserved at their exact indices.
 */
export function buildSwatchesObject(name, slots) {
  const cleanName = String(name || "").trim() || "My Palette";
  const swatches = [];

  for (let i = 0; i < MAX_SWATCHES; i++) {
    const raw = slots[i];
    const hex = raw ? normalizeHex(raw) : null;
    if (!hex) {
      swatches.push(null);
      continue;
    }
    const [r, g, b] = hexToRgb(hex);
    const [h, s, v] = rgbToHsb(r, g, b);
    swatches.push({
      alpha: 1.0,
      origin: 2,
      colorSpace: 0,
      colorModel: 0,
      hue: round5(h),
      saturation: round5(s),
      brightness: round5(v),
      components: [round5(r), round5(g), round5(b)],
      version: "5.0",
      colorProfile: SRGB_PROFILE_B64,
    });
  }

  return {
    name: cleanName,
    swatches,
    colorProfiles: [
      {
        colorSpace: 0,
        name: "sRGB IEC61966-2.1",
        base64: SRGB_PROFILE_B64,
      },
    ],
  };
}

/** Encode a Procreate `.swatches` binary archive (Uint8Array) ready to write to disk or download. */
export function buildSwatchesZip(name, slots) {
  const json = JSON.stringify(buildSwatchesObject(name, slots));
  const data = new TextEncoder().encode(json);
  return zipStored([{ name: "Swatches.json", data }]);
}

export function slugifyFilename(name) {
  const slug = String(name || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "my-palette"}.swatches`;
}

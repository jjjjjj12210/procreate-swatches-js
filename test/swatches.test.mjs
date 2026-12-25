import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_SWATCHES,
  normalizeHex,
  parseColors,
  buildSwatchesObject,
  buildSwatchesZip,
  sortColorsByHue,
  sortColorsByLightness,
  slugifyFilename,
} from "../src/index.mjs";

test("normalizeHex supports #RGB, #RRGGBB and bare hex", () => {
  assert.equal(normalizeHex("#f0a"), "#FF00AA");
  assert.equal(normalizeHex("1e293b"), "#1E293B");
  assert.equal(normalizeHex("not-a-hex"), null);
});

test("parseColors extracts Coolors URLs, RGB and HEX in order without duplicates", () => {
  const input = `
    https://coolors.co/palette/264653-2a9d8f-e9c46a
    rgb(244, 162, 97)
    #e76f51 #264653
  `;
  assert.deepEqual(parseColors(input), ["#264653", "#2A9D8F", "#E9C46A", "#F4A261", "#E76F51"]);
});

test("buildSwatchesObject preserves null spacer slots and pads to 30", () => {
  const obj = buildSwatchesObject("Warm Browns", ["#4A2C2A", null, "#C89D7C"]);
  assert.equal(obj.name, "Warm Browns");
  assert.equal(obj.swatches.length, MAX_SWATCHES);
  assert.ok(obj.swatches[0]);
  assert.equal(obj.swatches[1], null);
  assert.ok(obj.swatches[2]);
  assert.equal(obj.swatches[29], null);
  assert.equal(obj.swatches[0].version, "5.0");
});

test("buildSwatchesZip produces valid stored ZIP containing Swatches.json", () => {
  const zip = buildSwatchesZip("Test Set", ["#FF0000", "#00FF00", "#0000FF"]);
  // Local file header signature PK\x03\x04
  assert.equal(zip[0], 0x50);
  assert.equal(zip[1], 0x4b);
  assert.equal(zip[2], 0x03);
  assert.equal(zip[3], 0x04);
  const text = new TextDecoder().decode(zip);
  assert.ok(text.includes("Swatches.json"));
  assert.ok(text.includes('"name":"Test Set"'));
});

test("sorting helpers and filename slugifier work cleanly", () => {
  assert.equal(slugifyFilename("Cozy Autumn 2026!"), "cozy-autumn-2026.swatches");
  assert.deepEqual(sortColorsByLightness(["#000000", "#FFFFFF", "#808080"]), ["#FFFFFF", "#808080", "#000000"]);
  assert.equal(sortColorsByHue(["#0000FF", "#FF0000", "#00FF00"])[0], "#FF0000");
});

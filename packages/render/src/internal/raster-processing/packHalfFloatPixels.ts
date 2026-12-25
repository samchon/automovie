import * as THREE from "three";

import { PQ } from "./PQ";
import { SCREEN_VIEW } from "./SCREEN_VIEW";

/**
 * Average each `factor`-by-`factor` block of RGBA16F half-float texels and pack
 * top-down 16-bit RGBA bytes (`rgba64le`, 8 bytes per pixel) in the requested
 * transfer encoding.
 *
 * For `"pq"` and `"hlg"`, the input holds uncut linear BT.709 light where 1.0
 * equals diffuse white (`SCREEN_VIEW.white` = 203 cd/m²), preserving highlights
 * above white up to 10,000 cd/m² (PQ) or 1,000 cd/m² (HLG). For `"srgb"`, the
 * input holds half-float display-encoded sRGB samples in [0, 1].
 *
 * @reference Rec. ITU-R BT.2100-2, tables 4 and 5; Report ITU-R BT.2408-7,
 *   section 2.1.
 */
export function packHalfFloatPixels(
  halves: Uint16Array,
  width: number,
  height: number,
  factor: number,
  encoding: "srgb" | "pq" | "hlg",
  flipY: boolean = true,
  out?: Uint8Array,
): Uint8Array {
  const expected: number = width * height * 4;
  if (halves.length !== expected)
    throw new Error(
      `Half-float buffer of ${width}x${height} needs ${expected} values, got ${halves.length}`,
    );
  if (factor < 1 || factor % 1 !== 0 || width % factor !== 0 || height % factor !== 0)
    throw new Error(
      `Cannot downsample ${width}x${height} half-float buffer by factor ${factor}`,
    );
  const outWidth: number = width / factor;
  const outHeight: number = height / factor;
  const outBytes: number = outWidth * outHeight * 8;
  const target: Uint8Array =
    out !== undefined && out.length === outBytes ? out : new Uint8Array(outBytes);
  const blockCount: number = factor * factor;
  const rowStride: number = width * 4;

  for (let oy: number = 0; oy < outHeight; ++oy) {
    for (let ox: number = 0; ox < outWidth; ++ox) {
      let r: number = 0;
      let g: number = 0;
      let b: number = 0;
      let a: number = 0;
      for (let sy: number = 0; sy < factor; ++sy) {
        const yTop: number = oy * factor + sy;
        const ySrc: number = flipY ? height - 1 - yTop : yTop;
        let at: number = ySrc * rowStride + ox * factor * 4;
        for (let sx: number = 0; sx < factor; ++sx) {
          r += THREE.DataUtils.fromHalfFloat(halves[at]!);
          g += THREE.DataUtils.fromHalfFloat(halves[at + 1]!);
          b += THREE.DataUtils.fromHalfFloat(halves[at + 2]!);
          a += THREE.DataUtils.fromHalfFloat(halves[at + 3]!);
          at += 4;
        }
      }
      r /= blockCount;
      g /= blockCount;
      b /= blockCount;
      a /= blockCount;

      let er: number;
      let eg: number;
      let eb: number;
      if (encoding === "pq") {
        er = PQ.encode(Math.min(10_000, Math.max(0, r * SCREEN_VIEW.white)));
        eg = PQ.encode(Math.min(10_000, Math.max(0, g * SCREEN_VIEW.white)));
        eb = PQ.encode(Math.min(10_000, Math.max(0, b * SCREEN_VIEW.white)));
      } else if (encoding === "hlg") {
        const dr: number = Math.max(0, (r * SCREEN_VIEW.white) / SCREEN_VIEW.peak);
        const dg: number = Math.max(0, (g * SCREEN_VIEW.white) / SCREEN_VIEW.peak);
        const db: number = Math.max(0, (b * SCREEN_VIEW.white) / SCREEN_VIEW.peak);
        const yd: number = 0.2126 * dr + 0.7152 * dg + 0.0722 * db;
        const gain: number = yd > 0 ? yd ** (-1 / 6) : 0;
        er = encodeHlg(Math.min(1, dr * gain));
        eg = encodeHlg(Math.min(1, dg * gain));
        eb = encodeHlg(Math.min(1, db * gain));
      } else {
        er = Math.min(1, Math.max(0, r));
        eg = Math.min(1, Math.max(0, g));
        eb = Math.min(1, Math.max(0, b));
      }
      const ea: number = Math.min(1, Math.max(0, a));
      const dst: number = (oy * outWidth + ox) * 8;
      writeU16LE(target, dst, Math.round(er * 65_535));
      writeU16LE(target, dst + 2, Math.round(eg * 65_535));
      writeU16LE(target, dst + 4, Math.round(eb * 65_535));
      writeU16LE(target, dst + 6, Math.round(ea * 65_535));
    }
  }
  return target;
}

/** Rec. ITU-R BT.2100-2 Table 5 HLG opto-electronic transfer function. */
function encodeHlg(signal: number): number {
  if (signal <= 0) return 0;
  if (signal <= 1 / 12) return Math.sqrt(3 * signal);
  return 0.17883277 * Math.log(12 * signal - 0.28466892) + 0.55991073;
}

function writeU16LE(bytes: Uint8Array, offset: number, value: number): void {
  const clamped: number = Math.min(65_535, Math.max(0, value));
  bytes[offset] = clamped & 255;
  bytes[offset + 1] = (clamped >>> 8) & 255;
}

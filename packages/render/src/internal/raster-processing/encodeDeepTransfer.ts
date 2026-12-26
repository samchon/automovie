import { AutoMovieGeometryMath } from "@automovie/geometry";

import { PQ } from "./PQ";
import { SCREEN_VIEW } from "./SCREEN_VIEW";

/**
 * Encode one pixel of straight-alpha linear light (for `"pq"` / `"hlg"`, where
 * `1.0` equals `SCREEN_VIEW.white` = 203 cd/m²) or display-encoded `"srgb"`
 * into four little-endian 16-bit unsigned integers (`rgba64le`) at `offset`.
 *
 * @reference Rec. ITU-R BT.2100-2, tables 4 and 5; Report ITU-R BT.2408-7,
 *   section 2.1.
 */
export function encodeDeepTransfer(
  r: number,
  g: number,
  b: number,
  a: number,
  encoding: "srgb" | "pq" | "hlg",
  target: Uint8Array,
  offset: number,
): void {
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
    const gain: number = yd > 0 ? AutoMovieGeometryMath.pow(yd, -1 / 6) : 0;
    er = encodeHlg(Math.min(1, dr * gain));
    eg = encodeHlg(Math.min(1, dg * gain));
    eb = encodeHlg(Math.min(1, db * gain));
  } else {
    er = Math.min(1, Math.max(0, r));
    eg = Math.min(1, Math.max(0, g));
    eb = Math.min(1, Math.max(0, b));
  }
  const ea: number = Math.min(1, Math.max(0, a));
  writeU16LE(target, offset, Math.round(er * 65_535));
  writeU16LE(target, offset + 2, Math.round(eg * 65_535));
  writeU16LE(target, offset + 4, Math.round(eb * 65_535));
  writeU16LE(target, offset + 6, Math.round(ea * 65_535));
}

/** Rec. ITU-R BT.2100-2 Table 5 HLG opto-electronic transfer function. */
function encodeHlg(signal: number): number {
  if (signal <= 0) return 0;
  if (signal <= 1 / 12) return Math.sqrt(3 * signal);
  return 0.17883277 * AutoMovieGeometryMath.log(12 * signal - 0.28466892) + 0.55991073;
}

function writeU16LE(bytes: Uint8Array, offset: number, value: number): void {
  const clamped: number = Math.min(65_535, Math.max(0, value));
  bytes[offset] = clamped & 255;
  bytes[offset + 1] = (clamped >>> 8) & 255;
}

import { AutoMovieGeometryMath } from "@automovie/geometry";

import { SCREEN_VIEW } from "./SCREEN_VIEW";
import { encodePqCode } from "./encodePqCode";
import { evaluateHlgOetfHermite } from "./evaluateHlgOetfHermite";
import { evaluateNegSixthHermite } from "./evaluateNegSixthHermite";

/**
 * Half-integer tie guard in 16-bit code units. The combined Hermite error on
 * `[0, 1]` is `< 4e-9` (`< 2.63e-4` code steps); any scaled value farther than
 * `TIE_MARGIN` from `k + 0.5` is proved to round identically to exact BT.2100-2.
 */
const TIE_MARGIN: number = 1e-3;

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
  const ea: number = Math.min(1, Math.max(0, a));
  writeU16LE(target, offset + 6, Math.round(ea * 65_535));
  if (encoding === "pq") {
    writeU16LE(target, offset, encodePqCode(r));
    writeU16LE(target, offset + 2, encodePqCode(g));
    writeU16LE(target, offset + 4, encodePqCode(b));
    return;
  }
  if (encoding === "hlg") {
    if (r === g && g === b) {
      const d: number = Math.max(0, (r * SCREEN_VIEW.white) / SCREEN_VIEW.peak);
      if (d <= 0) {
        writeU16LE(target, offset, 0);
        writeU16LE(target, offset + 2, 0);
        writeU16LE(target, offset + 4, 0);
        return;
      }
      const yd: number = 0.2126 * d + 0.7152 * d + 0.0722 * d;
      const [code] = quantizeHlgChannels(d, d, d, yd, true);
      writeU16LE(target, offset, code);
      writeU16LE(target, offset + 2, code);
      writeU16LE(target, offset + 4, code);
      return;
    }
    const dr: number = Math.max(0, (r * SCREEN_VIEW.white) / SCREEN_VIEW.peak);
    const dg: number = Math.max(0, (g * SCREEN_VIEW.white) / SCREEN_VIEW.peak);
    const db: number = Math.max(0, (b * SCREEN_VIEW.white) / SCREEN_VIEW.peak);
    const yd: number = 0.2126 * dr + 0.7152 * dg + 0.0722 * db;
    if (yd <= 0) {
      writeU16LE(target, offset, 0);
      writeU16LE(target, offset + 2, 0);
      writeU16LE(target, offset + 4, 0);
      return;
    }
    const [cr, cg, cb] = quantizeHlgChannels(dr, dg, db, yd, false);
    writeU16LE(target, offset, cr);
    writeU16LE(target, offset + 2, cg);
    writeU16LE(target, offset + 4, cb);
    return;
  }
  const er: number = Math.min(1, Math.max(0, r));
  const eg: number = Math.min(1, Math.max(0, g));
  const eb: number = Math.min(1, Math.max(0, b));
  writeU16LE(target, offset, Math.round(er * 65_535));
  writeU16LE(target, offset + 2, Math.round(eg * 65_535));
  writeU16LE(target, offset + 4, Math.round(eb * 65_535));
}

/**
 * Quantize display-normalized HLG channels `(dr, dg, db)` with luminance `yd > 0`
 * into 16-bit codes, sharing at most one exact `yd^(-1/6)` fallback gain across
 * all channels that land within `TIE_MARGIN` of a half-integer code boundary.
 */
export function quantizeHlgChannels(
  dr: number,
  dg: number,
  db: number,
  yd: number,
  neutral: boolean,
  exactMath: {
    readonly pow: (base: number, exp: number) => number;
    readonly log: (x: number) => number;
  } = AutoMovieGeometryMath,
): readonly [number, number, number] {
  const hermiteGain: number = evaluateNegSixthHermite(yd);
  let exactGain: number = -1;
  const quantizeOne = (channel: number): number => {
    const signal: number = Math.min(1, channel * hermiteGain);
    const scaled: number = evaluateHlgOetfHermite(signal) * 65_535;
    const dist: number = scaled - Math.floor(scaled) - 0.5;
    if (dist < -TIE_MARGIN || dist > TIE_MARGIN) return Math.round(scaled);
    if (exactGain < 0) exactGain = exactMath.pow(yd, -1 / 6);
    return Math.round(
      encodeHlgExact(Math.min(1, channel * exactGain), exactMath) * 65_535,
    );
  };
  if (neutral) {
    const code: number = quantizeOne(dr);
    return [code, code, code];
  }
  return [quantizeOne(dr), quantizeOne(dg), quantizeOne(db)];
}

/** Rec. ITU-R BT.2100-2 Table 5 HLG opto-electronic transfer function. */
function encodeHlgExact(
  signal: number,
  exactMath: { readonly log: (x: number) => number },
): number {
  if (signal <= 0) return 0;
  if (signal <= 1 / 12) return Math.sqrt(3 * signal);
  return 0.17883277 * exactMath.log(12 * signal - 0.28466892) +
    0.55991073;
}

function writeU16LE(bytes: Uint8Array, offset: number, value: number): void {
  const clamped: number = Math.min(65_535, Math.max(0, value));
  bytes[offset] = clamped & 255;
  bytes[offset + 1] = (clamped >>> 8) & 255;
}

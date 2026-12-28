import { SCREEN_VIEW } from "./SCREEN_VIEW";
import { encodePqCode } from "./encodePqCode";
import { quantizeHlgChannels } from "./quantizeHlgChannels";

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

function writeU16LE(bytes: Uint8Array, offset: number, value: number): void {
  const clamped: number = Math.min(65_535, Math.max(0, value));
  bytes[offset] = clamped & 255;
  bytes[offset + 1] = (clamped >>> 8) & 255;
}

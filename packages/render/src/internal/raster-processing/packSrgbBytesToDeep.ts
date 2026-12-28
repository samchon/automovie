import { SRGB_BYTE_LIGHT } from "./SRGB_BYTE_LIGHT";
import { encodeDeepTransfer } from "./encodeDeepTransfer";
import { encodeHlgNeutralCode } from "./encodeHlgNeutralCode";
import { encodePqCode } from "./encodePqCode";

/**
 * Convert top-down 8-bit straight-alpha sRGB RGBA bytes (4 bytes per pixel)
 * into top-down 16-bit `rgba64le` bytes (8 bytes per pixel) in the stated
 * transfer encoding.
 *
 * Used for composited transition or filler frames drawn onto an 8-bit sRGB
 * canvas during a >8-bit or HDR delivery: `"srgb"` widens each byte by 257,
 * while `"pq"` and `"hlg"` decode sRGB to linear light (`1.0` = diffuse white,
 * 203 cd/m²) and apply the matching HDR transfer function so diffuse white
 * matches uncut half-float frames without flashing to peak luminance.
 *
 * @param codes Optional 256-entry transfer LUT (`-1` for entries not yet
 *   evaluated): PQ codes when `encoding === "pq"`, neutral HLG codes when
 *   `encoding === "hlg"`. Populated lazily on first encounter of each byte.
 */
export function packSrgbBytesToDeep(
  bytes: Uint8Array,
  encoding: "srgb" | "pq" | "hlg",
  out?: Uint8Array,
  codes?: Int32Array,
): Uint8Array {
  const length: number = bytes.length * 2;
  const target: Uint8Array =
    out !== undefined && out.length === length ? out : new Uint8Array(length);
  if (encoding === "srgb") {
    for (let i: number = 0; i < bytes.length; ++i) {
      const value: number = bytes[i]!;
      target[2 * i] = value;
      target[2 * i + 1] = value;
    }
    return target;
  }
  if (encoding === "pq") {
    const table: Int32Array = codes ?? new Int32Array(256).fill(-1);
    for (
      let src: number = 0, dst: number = 0;
      src < bytes.length;
      src += 4, dst += 8
    ) {
      const r: number = bytes[src]!;
      const g: number = bytes[src + 1]!;
      const b: number = bytes[src + 2]!;
      const a: number = bytes[src + 3]! * 257;
      let cR: number = table[r]!;
      if (cR === -1) {
        cR = encodePqCode(SRGB_BYTE_LIGHT[r]!);
        table[r] = cR;
      }
      let cG: number = table[g]!;
      if (cG === -1) {
        cG = encodePqCode(SRGB_BYTE_LIGHT[g]!);
        table[g] = cG;
      }
      let cB: number = table[b]!;
      if (cB === -1) {
        cB = encodePqCode(SRGB_BYTE_LIGHT[b]!);
        table[b] = cB;
      }
      target[dst] = cR & 255;
      target[dst + 1] = cR >>> 8;
      target[dst + 2] = cG & 255;
      target[dst + 3] = cG >>> 8;
      target[dst + 4] = cB & 255;
      target[dst + 5] = cB >>> 8;
      target[dst + 6] = a & 255;
      target[dst + 7] = a >>> 8;
    }
    return target;
  }
  const neutralTable: Int32Array = codes ?? new Int32Array(256).fill(-1);
  for (
    let src: number = 0, dst: number = 0;
    src < bytes.length;
    src += 4, dst += 8
  ) {
    const r: number = bytes[src]!;
    const g: number = bytes[src + 1]!;
    const b: number = bytes[src + 2]!;
    if (r === g && g === b) {
      let code: number = neutralTable[r]!;
      if (code === -1) {
        code = encodeHlgNeutralCode(SRGB_BYTE_LIGHT[r]!);
        neutralTable[r] = code;
      }
      const a: number = bytes[src + 3]! * 257;
      const lo: number = code & 255;
      const hi: number = code >>> 8;
      target[dst] = lo;
      target[dst + 1] = hi;
      target[dst + 2] = lo;
      target[dst + 3] = hi;
      target[dst + 4] = lo;
      target[dst + 5] = hi;
      target[dst + 6] = a & 255;
      target[dst + 7] = a >>> 8;
    } else {
      encodeDeepTransfer(
        SRGB_BYTE_LIGHT[r]!,
        SRGB_BYTE_LIGHT[g]!,
        SRGB_BYTE_LIGHT[b]!,
        bytes[src + 3]! / 255,
        encoding,
        target,
        dst,
      );
    }
  }
  return target;
}

import { decodeSrgb } from "./decodeSrgb";
import { encodeDeepTransfer } from "./encodeDeepTransfer";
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
 */
export function packSrgbBytesToDeep(
  bytes: Uint8Array,
  encoding: "srgb" | "pq" | "hlg",
  out?: Uint8Array,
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
  const light: Float64Array = Float64Array.from(
    { length: 256 },
    (_: unknown, byte: number): number => decodeSrgb(byte / 255),
  );
  if (encoding === "pq") {
    // The quantizer takes each channel alone, so a byte has one code.
    const codes: Uint16Array = Uint16Array.from(light, encodePqCode);
    for (let at: number = 0; at < bytes.length; ++at) {
      const byte: number = bytes[at]!;
      const code: number = at % 4 === 3 ? byte * 257 : codes[byte]!;
      target[2 * at] = code & 255;
      target[2 * at + 1] = code >>> 8;
    }
    return target;
  }
  for (let src: number = 0, dst: number = 0; src < bytes.length; src += 4, dst += 8)
    encodeDeepTransfer(
      light[bytes[src]!]!,
      light[bytes[src + 1]!]!,
      light[bytes[src + 2]!]!,
      bytes[src + 3]! / 255,
      encoding,
      target,
      dst,
    );
  return target;
}

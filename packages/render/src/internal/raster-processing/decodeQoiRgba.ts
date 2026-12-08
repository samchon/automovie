const QOI_DECODE_INDEX: Int32Array = new Int32Array(64);

/**
 * Decode a QOI RGBA pixel stream produced by {@link encodeQoiRgba} into a
 * fresh `Uint8ClampedArray` of `expectedLength` bytes.
 */
export function decodeQoiRgba(
  src: Uint8Array,
  expectedLength: number,
): Uint8ClampedArray {
  if (expectedLength % 4 !== 0)
    throw new Error(
      `QOI output length ${expectedLength} is not a multiple of 4`,
    );
  const out: Uint8ClampedArray = new Uint8ClampedArray(expectedLength);
  if (expectedLength === 0) return out;

  QOI_DECODE_INDEX.fill(0);
  let r: number = 0;
  let g: number = 0;
  let b: number = 0;
  let a: number = 255;
  let run: number = 0;
  let p: number = 0;
  const srcLen: number = src.length;

  for (let i: number = 0; i < expectedLength; i += 4) {
    if (run > 0) {
      --run;
    } else {
      if (p >= srcLen)
        throw new Error(
          `Truncated QOI stream at pixel byte ${i} of ${expectedLength}`,
        );
      const b1: number = src[p++]!;
      if (b1 === 0xfe) {
        if (p + 3 > srcLen)
          throw new Error("Truncated QOI RGB op");
        r = src[p++]!;
        g = src[p++]!;
        b = src[p++]!;
      } else if (b1 === 0xff) {
        if (p + 4 > srcLen)
          throw new Error("Truncated QOI RGBA op");
        r = src[p++]!;
        g = src[p++]!;
        b = src[p++]!;
        a = src[p++]!;
      } else {
        const tag: number = b1 & 0xc0;
        if (tag === 0x00) {
          const px: number = QOI_DECODE_INDEX[b1]!;
          r = (px >>> 24) & 255;
          g = (px >>> 16) & 255;
          b = (px >>> 8) & 255;
          a = px & 255;
        } else if (tag === 0x40) {
          r = (r + ((b1 >> 4) & 3) - 2) & 255;
          g = (g + ((b1 >> 2) & 3) - 2) & 255;
          b = (b + (b1 & 3) - 2) & 255;
        } else if (tag === 0x80) {
          if (p >= srcLen) throw new Error("Truncated QOI LUMA op");
          const b2: number = src[p++]!;
          const vg: number = (b1 & 0x3f) - 32;
          r = (r + vg - 8 + ((b2 >> 4) & 0x0f)) & 255;
          g = (g + vg) & 255;
          b = (b + vg - 8 + (b2 & 0x0f)) & 255;
        } else {
          run = b1 & 0x3f;
        }
      }
      QOI_DECODE_INDEX[(r * 3 + g * 5 + b * 7 + a * 11) & 63] =
        (r << 24) | (g << 16) | (b << 8) | a;
    }
    out[i] = r;
    out[i + 1] = g;
    out[i + 2] = b;
    out[i + 3] = a;
  }
  return out;
}

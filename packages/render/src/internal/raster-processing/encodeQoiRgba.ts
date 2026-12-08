const QOI_INDEX: Int32Array = new Int32Array(64);

/**
 * Losslessly compress tightly packed RGBA bytes (`4 * pixelCount`) using the
 * Quite OK Image (QOI) pixel stream coding by Dominic Szablewski
 * (`https://qoiformat.org/`, MIT license).
 *
 * Returns `null` if the encoded stream would reach or exceed `rgba.length`,
 * allowing callers to fall back to uncompressed RGBA with zero worst-case
 * expansion.
 */
export function encodeQoiRgba(
  rgba: Uint8Array,
  target?: Uint8Array,
): Uint8Array | null {
  const length: number = rgba.length;
  if (length === 0) return new Uint8Array(0);
  if (length % 4 !== 0)
    throw new Error(`QOI RGBA buffer length ${length} is not a multiple of 4`);

  // Abort as soon as the encoded stream could reach the raw RGBA size.
  const limit: number = length - 5;
  if (limit <= 0) return null;
  const out: Uint8Array =
    target !== undefined && target.length >= length
      ? target
      : new Uint8Array(length);

  QOI_INDEX.fill(0);
  let p: number = 0;
  let run: number = 0;
  let pr: number = 0;
  let pg: number = 0;
  let pb: number = 0;
  let pa: number = 255;

  for (let i: number = 0; i < length; i += 4) {
    const r: number = rgba[i]!;
    const g: number = rgba[i + 1]!;
    const b: number = rgba[i + 2]!;
    const a: number = rgba[i + 3]!;
    if (r === pr && g === pg && b === pb && a === pa) {
      ++run;
      if (run === 62 || i + 4 === length) {
        if (p >= limit) return null;
        out[p++] = 0xc0 | (run - 1);
        run = 0;
      }
      continue;
    }
    if (run > 0) {
      if (p >= limit) return null;
      out[p++] = 0xc0 | (run - 1);
      run = 0;
    }
    if (p >= limit) return null;
    const hash: number = (r * 3 + g * 5 + b * 7 + a * 11) & 63;
    const px: number = (r << 24) | (g << 16) | (b << 8) | a;
    if (QOI_INDEX[hash] === px) {
      out[p++] = hash;
    } else {
      QOI_INDEX[hash] = px;
      if (a === pa) {
        const vr: number = ((r - pr) << 24) >> 24;
        const vg: number = ((g - pg) << 24) >> 24;
        const vb: number = ((b - pb) << 24) >> 24;
        const vgr: number = vr - vg;
        const vgb: number = vb - vg;
        if (vr > -3 && vr < 2 && vg > -3 && vg < 2 && vb > -3 && vb < 2) {
          out[p++] = 0x40 | ((vr + 2) << 4) | ((vg + 2) << 2) | (vb + 2);
        } else if (
          vgr > -9 &&
          vgr < 8 &&
          vg > -33 &&
          vg < 32 &&
          vgb > -9 &&
          vgb < 8
        ) {
          out[p++] = 0x80 | (vg + 32);
          out[p++] = ((vgr + 8) << 4) | (vgb + 8);
        } else {
          out[p++] = 0xfe;
          out[p++] = r;
          out[p++] = g;
          out[p++] = b;
        }
      } else {
        out[p++] = 0xff;
        out[p++] = r;
        out[p++] = g;
        out[p++] = b;
        out[p++] = a;
      }
    }
    pr = r;
    pg = g;
    pb = b;
    pa = a;
  }

  return out.subarray(0, p);
}

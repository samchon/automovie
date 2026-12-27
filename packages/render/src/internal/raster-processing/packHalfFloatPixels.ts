import * as THREE from "three";

import { encodeDeepTransfer } from "./encodeDeepTransfer";
import { encodePqCode } from "./encodePqCode";

/**
 * Average each `factor`-by-`factor` block of RGBA16F half-float texels and pack
 * top-down 16-bit RGBA bytes (`rgba64le`, 8 bytes per pixel) in the requested
 * transfer encoding.
 *
 * For `"pq"` and `"hlg"`, the input holds uncut linear BT.709 light where 1.0
 * equals diffuse white (`SCREEN_VIEW.white` = 203 cd/m²), preserving highlights
 * above white up to 10,000 cd/m² (PQ) or 1,000 cd/m² (HLG). For `"srgb"`, the
 * input holds half-float display-encoded sRGB samples in [0, 1]; when
 * `premultiplied` is true, colour is unpremultiplied by alpha so the output
 * carries straight alpha.
 *
 * @param codes The PQ code of each half, -1 for one that no picture has held yet. A
 *   caller of several pictures keeps it for them.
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
  premultiplied: boolean = false,
  codes: Int32Array = new Int32Array(encoding === "pq" ? 65_536 : 0).fill(-1),
): Uint8Array {
  const expected: number = width * height * 4;
  if (halves.length !== expected)
    throw new Error(
      `Half-float buffer of ${width}x${height} needs ${expected} values, got ${halves.length}`,
    );
  if (
    factor < 1 ||
    factor % 1 !== 0 ||
    width % factor !== 0 ||
    height % factor !== 0
  )
    throw new Error(
      `Cannot downsample ${width}x${height} half-float buffer by factor ${factor}`,
    );
  const outWidth: number = width / factor;
  const outHeight: number = height / factor;
  const outBytes: number = outWidth * outHeight * 8;
  const target: Uint8Array =
    out !== undefined && out.length === outBytes
      ? out
      : new Uint8Array(outBytes);

  // Fast path for GPU-downsampled, already top-down straight-alpha frames.
  if (factor === 1 && !flipY && !premultiplied) {
    const pixelCount: number = outWidth * outHeight;
    if (encoding === "pq") {
      packPqHalves(halves, target, codes);
      return target;
    }
    for (let i: number = 0; i < pixelCount; ++i) {
      const src: number = i * 4;
      encodeDeepTransfer(
        THREE.DataUtils.fromHalfFloat(halves[src]!),
        THREE.DataUtils.fromHalfFloat(halves[src + 1]!),
        THREE.DataUtils.fromHalfFloat(halves[src + 2]!),
        THREE.DataUtils.fromHalfFloat(halves[src + 3]!),
        encoding,
        target,
        i * 8,
      );
    }
    return target;
  }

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
      if (premultiplied) {
        if (a > 0) {
          r /= a;
          g /= a;
          b /= a;
        } else {
          r = 0;
          g = 0;
          b = 0;
        }
      }
      encodeDeepTransfer(
        r,
        g,
        b,
        a,
        encoding,
        target,
        (oy * outWidth + ox) * 8,
      );
    }
  }
  return target;
}

/**
 * Encode texels that nothing averages. The quantizer takes each channel alone,
 * and a half has 65,536 values, so each value met is encoded once.
 *
 * @param codes The code of each half, -1 for a value not met yet.
 */
function packPqHalves(
  halves: Uint16Array,
  target: Uint8Array,
  codes: Int32Array,
): void {
  for (let at: number = 0; at < halves.length; ++at) {
    const half: number = halves[at]!;
    let code: number;
    if (at % 4 === 3)
      code = Math.round(
        Math.min(1, Math.max(0, THREE.DataUtils.fromHalfFloat(half))) * 65_535,
      );
    else {
      if (codes[half] === -1)
        codes[half] = encodePqCode(THREE.DataUtils.fromHalfFloat(half));
      code = codes[half]!;
    }
    target[2 * at] = code & 255;
    target[2 * at + 1] = code >>> 8;
  }
}

import * as THREE from "three";

import { encodeDeepTransfer } from "./encodeDeepTransfer";
import { encodeHlgNeutralCode } from "./encodeHlgNeutralCode";
import { encodePqCode } from "./encodePqCode";

/**
 * Pixel count threshold above which a single-call unshared 65,536-entry LUT
 * pays back its 256 KiB fill. Callers that pass `codes` always reuse it.
 */
const LAZY_LUT_MIN_PIXELS: number = 128;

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
 * @param codes Optional 65,536-entry transfer LUT (`-1` for entries not yet
 *   evaluated): PQ codes when `encoding === "pq"`, neutral HLG codes when
 *   `encoding === "hlg"`. Ignored when `encoding === "srgb"`, `factor > 1`, or
 *   `premultiplied` is true.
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
  codes?: Int32Array,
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

  // Fast path for non-averaged straight-alpha frames (both top-down and bottom-up).
  if (factor === 1 && !premultiplied) {
    const pixelCount: number = outWidth * outHeight;
    if (encoding === "pq") {
      const table: Int32Array | undefined =
        codes ??
        (pixelCount >= LAZY_LUT_MIN_PIXELS
          ? new Int32Array(65_536).fill(-1)
          : undefined);
      packPqHalves(halves, width, height, flipY, target, table);
      return target;
    }
    if (encoding === "hlg") {
      const table: Int32Array | undefined =
        codes ??
        (pixelCount >= LAZY_LUT_MIN_PIXELS
          ? new Int32Array(65_536).fill(-1)
          : undefined);
      packHlgHalves(halves, width, height, flipY, target, table);
      return target;
    }
    if (!flipY) {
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
 * Encode PQ texels that nothing averages. The quantizer takes each channel
 * alone, and a half has 65,536 values, so each value met is encoded once when a
 * LUT is supplied or justified by image size.
 */
function packPqHalves(
  halves: Uint16Array,
  width: number,
  height: number,
  flipY: boolean,
  target: Uint8Array,
  codes: Int32Array | undefined,
): void {
  const rowStride: number = width * 4;
  for (let oy: number = 0; oy < height; ++oy) {
    const ySrc: number = flipY ? height - 1 - oy : oy;
    let src: number = ySrc * rowStride;
    let dst: number = oy * width * 8;
    for (let ox: number = 0; ox < width; ++ox) {
      const hR: number = halves[src]!;
      const hG: number = halves[src + 1]!;
      const hB: number = halves[src + 2]!;
      const hA: number = halves[src + 3]!;
      const cR: number = readPqCode(hR, codes);
      const cG: number = readPqCode(hG, codes);
      const cB: number = readPqCode(hB, codes);
      const cA: number = Math.round(
        Math.min(1, Math.max(0, THREE.DataUtils.fromHalfFloat(hA))) * 65_535,
      );
      target[dst] = cR & 255;
      target[dst + 1] = cR >>> 8;
      target[dst + 2] = cG & 255;
      target[dst + 3] = cG >>> 8;
      target[dst + 4] = cB & 255;
      target[dst + 5] = cB >>> 8;
      target[dst + 6] = cA & 255;
      target[dst + 7] = cA >>> 8;
      src += 4;
      dst += 8;
    }
  }
}

function readPqCode(half: number, codes: Int32Array | undefined): number {
  if (codes === undefined)
    return encodePqCode(THREE.DataUtils.fromHalfFloat(half));
  let code: number = codes[half]!;
  if (code === -1) {
    code = encodePqCode(THREE.DataUtils.fromHalfFloat(half));
    codes[half] = code;
  }
  return code;
}

/**
 * Encode HLG texels that nothing averages. Neutral pixels (`hR === hG === hB`)
 * reuse a lazy 65,536-entry half-float table; chromatic pixels evaluate via the
 * bounded Hermite fast path in `encodeDeepTransfer`.
 */
function packHlgHalves(
  halves: Uint16Array,
  width: number,
  height: number,
  flipY: boolean,
  target: Uint8Array,
  neutralCodes: Int32Array | undefined,
): void {
  const rowStride: number = width * 4;
  for (let oy: number = 0; oy < height; ++oy) {
    const ySrc: number = flipY ? height - 1 - oy : oy;
    let src: number = ySrc * rowStride;
    let dst: number = oy * width * 8;
    for (let ox: number = 0; ox < width; ++ox) {
      const hR: number = halves[src]!;
      const hG: number = halves[src + 1]!;
      const hB: number = halves[src + 2]!;
      const hA: number = halves[src + 3]!;
      if (hR === hG && hG === hB) {
        let code: number;
        if (neutralCodes === undefined)
          code = encodeHlgNeutralCode(THREE.DataUtils.fromHalfFloat(hR));
        else {
          code = neutralCodes[hR]!;
          if (code === -1) {
            code = encodeHlgNeutralCode(THREE.DataUtils.fromHalfFloat(hR));
            neutralCodes[hR] = code;
          }
        }
        const cA: number = Math.round(
          Math.min(1, Math.max(0, THREE.DataUtils.fromHalfFloat(hA))) * 65_535,
        );
        const lo: number = code & 255;
        const hi: number = code >>> 8;
        target[dst] = lo;
        target[dst + 1] = hi;
        target[dst + 2] = lo;
        target[dst + 3] = hi;
        target[dst + 4] = lo;
        target[dst + 5] = hi;
        target[dst + 6] = cA & 255;
        target[dst + 7] = cA >>> 8;
      } else {
        encodeDeepTransfer(
          THREE.DataUtils.fromHalfFloat(hR),
          THREE.DataUtils.fromHalfFloat(hG),
          THREE.DataUtils.fromHalfFloat(hB),
          THREE.DataUtils.fromHalfFloat(hA),
          "hlg",
          target,
          dst,
        );
      }
      src += 4;
      dst += 8;
    }
  }
}

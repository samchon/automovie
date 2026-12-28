import { AutoMovieGeometryMath } from "@automovie/geometry";

import { COVERAGE_BYTE_LIGHT } from "./COVERAGE_BYTE_LIGHT";
import type { ICoverageMipmap } from "./ICoverageMipmap";

/**
 * Halve an RGBA image bilinearly, averaging sRGB colour in linear light.
 *
 * Ported from `Generate2DMipsLinearFilter` in DirectXTex at 95231b6e (MIT,
 * Copyright (c) Microsoft Corporation), DirectXTex/DirectXTexMipmaps.cpp, with
 * the texel weights of `CreateLinearFilter` in DirectXTex/filters.h. Colour is
 * not weighted by alpha, as in the source.
 *
 * @reference [DirectXTex](https://github.com/microsoft/DirectXTex): the bilinear
 * halving
 */
export function halveCoverageMipmap(
  image: ICoverageMipmap,
  srgb: boolean,
): ICoverageMipmap {
  const width: number = Math.max(1, image.width >> 1);
  const height: number = Math.max(1, image.height >> 1);
  const result: Uint8Array = new Uint8Array(4 * width * height);
  const decoded: ArrayLike<number> = COVERAGE_BYTE_LIGHT[srgb
    ? "srgb"
    : "linear"];
  const srcData: Uint8Array = image.data;
  const srcWidth: number = image.width;
  const srcHeight: number = image.height;
  // Precompute horizontal filter indices and weights once across all rows.
  const col0: Int32Array = new Int32Array(width);
  const col1: Int32Array = new Int32Array(width);
  const leftW: Float64Array = new Float64Array(width);
  const rightW: Float64Array = new Float64Array(width);
  for (let x: number = 0; x < width; ++x) {
    const u: number = ((x + 0.5) * srcWidth) / width + 0.5;
    const right: number = Math.floor(u);
    const left: number = 1 + right - u;
    col0[x] = Math.max(0, right - 1);
    col1[x] = Math.min(srcWidth - 1, right);
    leftW[x] = left;
    rightW[x] = 1 - left;
  }
  for (let y: number = 0; y < height; ++y) {
    const v: number = ((y + 0.5) * srcHeight) / height + 0.5;
    const below: number = Math.floor(v);
    const top: number = 1 + below - v;
    const bottom: number = 1 - top;
    const row0: number = Math.max(0, below - 1) * srcWidth;
    const row1: number = Math.min(srcHeight - 1, below) * srcWidth;
    const outRow: number = y * width;
    for (let x: number = 0; x < width; ++x) {
      const c0: number = col0[x]!;
      const c1: number = col1[x]!;
      const left: number = leftW[x]!;
      const rightWeight: number = rightW[x]!;
      const a: number = 4 * (row0 + c0);
      const b: number = 4 * (row0 + c1);
      const c: number = 4 * (row1 + c0);
      const d: number = 4 * (row1 + c1);
      const r: number =
        top * (left * decoded[srcData[a]!]! +
          rightWeight * decoded[srcData[b]!]!) +
        bottom * (left * decoded[srcData[c]!]! +
          rightWeight * decoded[srcData[d]!]!);
      const g: number =
        top * (left * decoded[srcData[a + 1]!]! +
          rightWeight * decoded[srcData[b + 1]!]!) +
        bottom * (left * decoded[srcData[c + 1]!]! +
          rightWeight * decoded[srcData[d + 1]!]!);
      const bl: number =
        top * (left * decoded[srcData[a + 2]!]! +
          rightWeight * decoded[srcData[b + 2]!]!) +
        bottom * (left * decoded[srcData[c + 2]!]! +
          rightWeight * decoded[srcData[d + 2]!]!);
      const alpha: number =
        top * (left * srcData[a + 3]! + rightWeight * srcData[b + 3]!) +
        bottom * (left * srcData[c + 3]! + rightWeight * srcData[d + 3]!);
      const i: number = 4 * (outRow + x);
      if (srgb) {
        result[i] = Math.round(255 * linearToSrgb(r));
        result[i + 1] = Math.round(255 * linearToSrgb(g));
        result[i + 2] = Math.round(255 * linearToSrgb(bl));
      } else {
        result[i] = Math.round(255 * r);
        result[i + 1] = Math.round(255 * g);
        result[i + 2] = Math.round(255 * bl);
      }
      result[i + 3] = Math.round(alpha);
    }
  }
  return { data: result, width, height };
}

/** Match Three.js `LinearToSRGB` transfer curve directly without per-pixel Color dispatch. */
function linearToSrgb(c: number): number {
  return c < 0.0031308
    ? c * 12.92
    : 1.055 * AutoMovieGeometryMath.pow(c, 0.41666) - 0.055;
}

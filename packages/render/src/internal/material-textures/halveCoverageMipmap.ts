import * as THREE from "three";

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
  const color: THREE.Color = new THREE.Color();
  const space: THREE.ColorSpace = srgb
    ? THREE.SRGBColorSpace
    : THREE.LinearSRGBColorSpace;
  const decoded: Float64Array = new Float64Array(256);
  for (let byte: number = 0; byte < 256; ++byte) {
    const value: number = byte / 255;
    decoded[byte] = color.setRGB(value, value, value, space).r;
  }
  const srcData: Uint8Array = image.data;
  const srcWidth: number = image.width;
  const srcHeight: number = image.height;
  const encoded: THREE.RGB = { r: 0, g: 0, b: 0 };
  for (let y: number = 0; y < height; ++y) {
    const v: number = ((y + 0.5) * srcHeight) / height + 0.5;
    const below: number = Math.floor(v);
    const top: number = 1 + below - v;
    const bottom: number = 1 - top;
    const row0: number = Math.max(0, below - 1) * srcWidth;
    const row1: number = Math.min(srcHeight - 1, below) * srcWidth;
    for (let x: number = 0; x < width; ++x) {
      const u: number = ((x + 0.5) * srcWidth) / width + 0.5;
      const right: number = Math.floor(u);
      const left: number = 1 + right - u;
      const rightWeight: number = 1 - left;
      const column0: number = Math.max(0, right - 1);
      const column1: number = Math.min(srcWidth - 1, right);
      const a: number = 4 * (row0 + column0);
      const b: number = 4 * (row0 + column1);
      const c: number = 4 * (row1 + column0);
      const d: number = 4 * (row1 + column1);
      const r: number =
        top * (left * decoded[srcData[a]!]! +
          rightWeight * decoded[srcData[b]!]!) +
        bottom * (left * decoded[srcData[c]!]! +
          rightWeight * decoded[srcData[d]!]!);
      const g: number =
        top * (left * decoded[srcData[a +
          1]!]! +
          rightWeight * decoded[srcData[b +
          1]!]!) +
        bottom * (left * decoded[srcData[c +
          1]!]! +
          rightWeight * decoded[srcData[d +
          1]!]!);
      const bl: number =
        top * (left * decoded[srcData[a +
          2]!]! +
          rightWeight * decoded[srcData[b +
          2]!]!) +
        bottom * (left * decoded[srcData[c +
          2]!]! +
          rightWeight * decoded[srcData[d +
          2]!]!);
      const alpha: number =
        top * (left * (srcData[a +
          3]! /
          255) +
          rightWeight * (srcData[b +
          3]! /
          255)) +
        bottom * (left * (srcData[c +
          3]! /
          255) +
          rightWeight * (srcData[d +
          3]! /
          255));
      color.setRGB(r, g, bl).getRGB(encoded, space);
      const i: number = 4 * (y * width + x);
      result[i] = Math.round(255 * encoded.r);
      result[i + 1] = Math.round(255 * encoded.g);
      result[i + 2] = Math.round(255 * encoded.b);
      result[i + 3] = Math.round(255 * alpha);
    }
  }
  return { data: result, width, height };
}

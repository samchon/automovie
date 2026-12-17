import * as THREE from "three";

import type { ICoverageMipmap } from "./ICoverageMipmap";

/**
 * Halve an RGBA image bilinearly, averaging sRGB colour in linear light.
 *
 * Ported from `Generate2DMipsLinearFilter` in DirectXTex at 95231b6e (MIT,
 * Copyright (c) Microsoft Corporation), DirectXTex/DirectXTexMipmaps.cpp, with
 * the texel weights of `CreateLinearFilter` in DirectXTex/filters.h. Colour is
 * not weighted by alpha, as in the source.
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
  const decoded: Float64Array = Float64Array.from(
    { length: 256 },
    (_: unknown, byte: number): number => {
      const value: number = byte / 255;
      return color.setRGB(value, value, value, space).r;
    },
  );
  const encoded: THREE.RGB = { r: 0, g: 0, b: 0 };
  for (let y: number = 0; y < height; ++y) {
    const v: number = ((y + 0.5) * image.height) / height + 0.5;
    const below: number = Math.floor(v);
    const top: number = 1 + below - v;
    const row0: number = Math.max(0, below - 1) * image.width;
    const row1: number = Math.min(image.height - 1, below) * image.width;
    for (let x: number = 0; x < width; ++x) {
      const u: number = ((x + 0.5) * image.width) / width + 0.5;
      const right: number = Math.floor(u);
      const left: number = 1 + right - u;
      const column0: number = Math.max(0, right - 1);
      const column1: number = Math.min(image.width - 1, right);
      const a: number = 4 * (row0 + column0);
      const b: number = 4 * (row0 + column1);
      const c: number = 4 * (row1 + column0);
      const d: number = 4 * (row1 + column1);
      function blend(channel: number, table: Float64Array | null): number {
        function read(at: number): number {
          const byte: number = image.data[at + channel]!;
          return table === null ? byte / 255 : table[byte]!;
        }
        return (
          top * (left * read(a) + (1 - left) * read(b)) +
          (1 - top) * (left * read(c) + (1 - left) * read(d))
        );
      }
      color
        .setRGB(blend(0, decoded), blend(1, decoded), blend(2, decoded))
        .getRGB(encoded, space);
      const i: number = 4 * (y * width + x);
      result[i] = Math.round(255 * encoded.r);
      result[i + 1] = Math.round(255 * encoded.g);
      result[i + 2] = Math.round(255 * encoded.b);
      result[i + 3] = Math.round(255 * blend(3, null));
    }
  }
  return { data: result, width, height };
}

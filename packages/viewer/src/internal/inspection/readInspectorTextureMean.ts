import * as THREE from "three";

import { readInspectorTexturePixels } from "./readInspectorTexturePixels";

/**
 * The mean of a texture's texels in linear light, or null for a texture whose
 * texels cannot be read.
 *
 * @param texture The base colour texture.
 * @param cutout Whether alpha hides texels, so that each counts by its alpha.
 */
export function readInspectorTextureMean(
  texture: THREE.Texture,
  cutout: boolean,
): THREE.Color | null {
  const pixels: ReturnType<typeof readInspectorTexturePixels> =
    readInspectorTexturePixels(texture);
  if (pixels === null) return null;
  const { data, channels }: typeof pixels = pixels;
  const whole: number = data instanceof Float32Array ? 1 : 255;
  // Texels are bytes or already linear, so each byte is turned to light once.
  const light: Float64Array | null =
    whole === 1
      ? null
      : Float64Array.from({ length: 256 }, (
        _: unknown,
        byte: number,
      ): number => {
          const share: number = byte / whole;
          return new THREE.Color().setRGB(
            share,
            share,
            share,
            texture.colorSpace,
          ).r;
        });
  const sums: [number, number, number] = [0, 0, 0];
  let weight: number = 0;
  for (let at: number = 0; at < data.length; at += channels) {
    const alpha: number =
      cutout && channels === 4 ? data[at + 3]! / whole : 1;
    weight += alpha;
    // A texture with fewer channels leaves the others black, as a shader reads it.
    for (let channel: number = 0; channel < Math.min(3, channels); channel++) {
      const value: number = data[at + channel]!;
      sums[channel]! += alpha * (light === null ? value : light[value]!);
    }
  }
  return weight === 0
    ? null
    : new THREE.Color(sums[0] / weight, sums[1] / weight, sums[2] / weight);
}

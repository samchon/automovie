import * as THREE from "three";

import { readInspectorTexturePixels } from "./readInspectorTexturePixels";

/** Texels that are enough for the colour of a field of some pixels. */
const MOST: number = 4096;

/** Steps of this share of a whole fall between all earlier ones, so no pattern of the texture meets them. */
const GOLDEN: number = (Math.sqrt(5) - 1) / 2;

/**
 * The mean of a texture's texels in linear light, or null for a texture whose
 * texels cannot be read. A large texture is read at some texels spread over it.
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
  const texels: number = data.length / channels;
  const count: number = Math.min(texels, MOST);
  for (let sample: number = 0; sample < count; ++sample) {
    const texel: number = count === texels ? sample : Math.floor(((sample * GOLDEN) % 1) * texels);
    const at: number = channels * texel;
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

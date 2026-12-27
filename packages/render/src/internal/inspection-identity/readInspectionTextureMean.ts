import * as THREE from "three";

import { readInspectionTexturePixels } from "./readInspectionTexturePixels";

/** Maximum texel samples used to estimate a large texture's mean colour. */
const MOST: number = 4096;

/** Golden-ratio quasi-random stride so periodic patterns are never aliased. */
const GOLDEN: number = (Math.sqrt(5) - 1) / 2;

/**
 * Mean of a texture's texels in linear light, or `null` when unreadable.
 *
 * @param texture Base colour texture.
 * @param cutout Whether alpha hides texels so each texel is alpha-weighted.
 */
export function readInspectionTextureMean(
  texture: THREE.Texture,
  cutout: boolean,
): THREE.Color | null {
  const pixels = readInspectionTexturePixels(texture);
  if (pixels === null) return null;
  const { data, channels } = pixels;
  const whole: number = data instanceof Float32Array ? 1 : 255;
  const light: number[] = [];
  const color: THREE.Color = new THREE.Color();
  function linear(value: number): number {
    if (whole === 1) return value;
    const share: number = value / whole;
    return (light[value] ??=
      color.setRGB(share, share, share, texture.colorSpace).r);
  }
  const sums: [number, number, number] = [0, 0, 0];
  let weight: number = 0;
  const texels: number = data.length / channels;
  const count: number = Math.min(texels, MOST);
  for (let sample: number = 0; sample < count; ++sample) {
    const texel: number =
      count === texels
        ? sample
        : Math.floor(((sample * GOLDEN) % 1) * texels);
    const at: number = channels * texel;
    const alpha: number =
      cutout && channels === 4 ? data[at + 3]! / whole : 1;
    weight += alpha;
    for (let channel: number = 0; channel < Math.min(3, channels); channel++) {
      const value: number = data[at + channel]!;
      sums[channel]! += alpha * linear(value);
    }
  }
  return weight === 0
    ? null
    : new THREE.Color(sums[0] / weight, sums[1] / weight, sums[2] / weight);
}

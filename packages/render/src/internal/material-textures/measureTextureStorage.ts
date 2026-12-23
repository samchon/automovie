import * as THREE from "three";

import { isData3DTexture } from "../three-kinds/isData3DTexture";
import { isFramebufferTexture } from "../three-kinds/isFramebufferTexture";
import type { ITextureExtent } from "./ITextureExtent";
import { measureTextureLevel } from "./measureTextureLevel";

/**
 * Bytes of all levels of a texture of one face: the levels three.js generates,
 * else the levels the texture brings, else its base alone. A volume halves its
 * depth with each level; the layers of an array stay. Null for a format without
 * a known size.
 *
 * @param texture The texture, for its format, type and way to its levels.
 * @param extent Size of the base level.
 * @param depth Slices of a volume or layers of an array, one for a plain image.
 * @param given Levels the texture brings.
 */
export function measureTextureStorage(
  texture: THREE.Texture,
  extent: ITextureExtent,
  depth: number,
  given: readonly ITextureExtent[],
): number | null {
  const generated: boolean =
    texture.generateMipmaps ||
    (isFramebufferTexture(texture) &&
      texture.minFilter !== THREE.NearestFilter &&
      texture.minFilter !== THREE.LinearFilter);
  const count: number = generated
    ? Math.floor(Math.log2(Math.max(extent.width, extent.height))) + 1
    : Math.max(1, given.length);
  const volume: boolean = isData3DTexture(texture);
  let total: number = 0;
  for (let level: number = 0; level < count; ++level) {
    const bytes: number | null = measureTextureLevel(
      texture,
      generated || given.length === 0
        ? {
            width: Math.max(1, Math.floor(extent.width / 2 ** level)),
            height: Math.max(1, Math.floor(extent.height / 2 ** level)),
          }
        : given[level]!,
    );
    if (bytes === null) return null;
    total +=
      bytes * (volume ? Math.max(1, Math.floor(depth / 2 ** level)) : depth);
  }
  return total;
}

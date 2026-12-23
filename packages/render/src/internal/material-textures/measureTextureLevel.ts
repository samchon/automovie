import * as THREE from "three";

import type { ITextureExtent } from "./ITextureExtent";
import { SIZED_FORMAT_BYTES } from "./SIZED_FORMAT_BYTES";
import { readDepthTexelBytes } from "./readDepthTexelBytes";

/**
 * Bytes of one level of a texture in the format it is uploaded with: a stated
 * sized format first, then a depth format, then the pair of format and type,
 * block-compressed formats by whole blocks. Null for a format three.js has no
 * size for.
 */
export function measureTextureLevel(
  texture: THREE.Texture,
  level: ITextureExtent,
): number | null {
  const texels: number = level.width * level.height;
  const sizes: Readonly<Partial<Record<THREE.PixelFormatGPU, number>>> =
    SIZED_FORMAT_BYTES;
  const sized: number | undefined =
    texture.internalFormat === null ? undefined : sizes[texture.internalFormat];
  if (sized !== undefined) return texels * sized;
  const { format, type } = texture;
  if (format === THREE.DepthFormat || format === THREE.DepthStencilFormat) {
    const depth: number | null = readDepthTexelBytes(
      type,
      format === THREE.DepthStencilFormat,
    );
    return depth === null ? null : texels * depth;
  }
  try {
    return THREE.TextureUtils.getByteLength(
      level.width,
      level.height,
      // Three components take the same bytes read as numbers or as integers.
      format === THREE.RGBIntegerFormat ? THREE.RGBFormat : format,
      type,
    );
  } catch {
    // It throws for a format or a type without a size; nothing asks beforehand.
    return null;
  }
}

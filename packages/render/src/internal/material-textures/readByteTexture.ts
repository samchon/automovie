import * as THREE from "three";

import type { ITextureCache } from "./ITextureCache";
import { assignTextureColorSpace } from "./assignTextureColorSpace";

/**
 * The texture that an sRGB binding of a decoded asset is cloned from.
 *
 * It is the original itself, or, for one of half floats that are not linear light, a
 * copy in bytes that the cache makes with the first such binding and releases with the wrappers.
 */
export function readByteTexture(
  cache: ITextureCache,
  asset: string,
  original: THREE.Texture,
): THREE.Texture {
  if (
    original.type !== THREE.HalfFloatType ||
    original.colorSpace === THREE.LinearSRGBColorSpace
  )
    return original;
  const held: THREE.Texture | undefined = cache.bytes.get(asset);
  if (held !== undefined) return held;
  const bytes: THREE.Texture = original.clone();
  assignTextureColorSpace(bytes, THREE.SRGBColorSpace);
  cache.bytes.set(asset, bytes);
  cache.issued.push(bytes);
  return bytes;
}

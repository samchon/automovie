import { AutoMovieGeometryRenderTexture } from "@automovie/geometry";
import type { AutoMovieTextureBinding } from "@automovie/interface";
import type * as THREE from "three";

import type { ITextureCache } from "./ITextureCache";
import { assertTextureCacheLive } from "./assertTextureCacheLive";
import { readByteTexture } from "./readByteTexture";

/**
 * Issue a binding-private wrapper over the binding's primed source.
 *
 * The wrapper is the source's `clone()`, which shares its `Source` while
 * keeping binding state private. The wrappers of sRGB bindings share the bytes of
 * a deeper image, which the device decodes. An asset that was never primed throws instead
 * of answering the host's "no such map".
 */
export function resolveTextureCacheBinding(
  cache: ITextureCache,
  binding: AutoMovieTextureBinding,
): THREE.Texture {
  assertTextureCacheLive(cache);
  const asset: string = AutoMovieGeometryRenderTexture.bindingAsset(binding);
  const source: THREE.Texture | undefined = cache.sources.get(asset);
  if (source === undefined)
    throw new Error(
      `Texture asset "${asset}" was never primed into this shot cache.`,
    );
  const clone: THREE.Texture = (
    typeof binding !== "string" && binding.colorSpace === "srgb"
      ? readByteTexture(cache, asset, source)
      : source
  ).clone();
  cache.issued.push(clone);
  return clone;
}

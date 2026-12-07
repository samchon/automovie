import type { IAutoMovieImage } from "@automovie/interface";
import type * as THREE from "three";

import type { ITextureCache } from "./ITextureCache";
import { decodeImage } from "./decodeImage";

/**
 * Decode one asset at most once: from a model's carried image, or else through
 * the host loader.
 *
 * The decode is registered before the loader runs, so a loader that requests
 * close synchronously still leaves it owned.
 */
export function decodeTextureCacheAsset(
  cache: ITextureCache,
  asset: string,
  image: IAutoMovieImage | undefined,
): Promise<THREE.Texture> {
  const existing: Promise<THREE.Texture> | undefined =
    cache.pending.get(asset);
  if (existing !== undefined) return existing;
  const decoding: Promise<THREE.Texture> = Promise.resolve()
    .then(
      (): Promise<THREE.Texture> =>
        image === undefined ? cache.load(asset) : decodeImage(image),
    )
    .then((texture: THREE.Texture): THREE.Texture => {
      cache.sources.set(asset, texture);
      return texture;
    });
  cache.pending.set(asset, decoding);
  return decoding;
}

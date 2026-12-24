import type { IAutoMovieImage } from "@automovie/interface";
import type * as THREE from "three";

import type { IDrawFault } from "../draw-faults/IDrawFault";
import { setDrawFault } from "../draw-faults/setDrawFault";
import type { ITextureCache } from "./ITextureCache";
import { createMissingTexture } from "./createMissingTexture";
import { decodeImage } from "./decodeImage";
import { fitTextureEdge } from "./fitTextureEdge";

/**
 * Decode one asset at most once: from a model's carried image, or else through
 * the host loader.
 *
 * The decode is registered before the loader runs, so a loader that requests
 * close synchronously still leaves it owned.
 *
 * An asset that cannot be read becomes one white texel that carries the fault, so
 * a material leaves its slot empty and names it, and everything else is drawn. An
 * image longer than the renderer stores is made smaller.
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
    // One white texel needs no smaller size, so what is missing passes the next step as it is.
    .catch((error: unknown): THREE.Texture => createMissingTexture({
      code: "texture-missing",
      about: asset,
      message: `The texture "${asset}" is left out, because it could not be read: ${error instanceof Error ? error.message : String(error)}`,
    }))
    .then((texture: THREE.Texture): THREE.Texture => {
      const fault: IDrawFault | null = cache.textureEdge === null ? null : fitTextureEdge(texture, asset, cache.textureEdge);
      if (fault === null) return texture;
      if (fault.code !== "texture-missing") {
        setDrawFault(texture, fault);
        return texture;
      }
      texture.dispose();
      return createMissingTexture(fault);
    })
    .then((texture: THREE.Texture): THREE.Texture => {
      cache.sources.set(asset, texture);
      return texture;
    });
  cache.pending.set(asset, decoding);
  return decoding;
}

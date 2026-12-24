import { AutoMovieGeometryRenderTexture } from "@automovie/geometry";
import type {
  AutoMovieTextureBinding,
  IAutoMovieImage,
} from "@automovie/interface";
import type * as THREE from "three";

import { setDrawFault } from "../draw-faults/setDrawFault";
import type { ITextureCache } from "./ITextureCache";
import { assertTextureCacheLive } from "./assertTextureCacheLive";
import { decodeTextureCacheAsset } from "./decodeTextureCacheAsset";

/**
 * Decode every distinct asset the bindings name, at most once each.
 *
 * An id that names one of `images` decodes from those bytes; every other id
 * goes to the host loader. One id names one image for the whole shot: the first
 * one that was given is drawn, and the texture names a second, different one as a
 * fault. {@link decodeTextureCacheAsset} says what is drawn of an image that
 * cannot be read or is too long.
 */
export async function primeTextureCache(
  cache: ITextureCache,
  bindings: Iterable<AutoMovieTextureBinding | null | undefined>,
  images: readonly IAutoMovieImage[],
): Promise<void> {
  assertTextureCacheLive(cache);
  const assets: Set<string> = new Set<string>();
  for (const binding of bindings)
    if (binding !== null && binding !== undefined)
      assets.add(AutoMovieGeometryRenderTexture.bindingAsset(binding));
  const carried: Map<string, IAutoMovieImage> = new Map<
    string,
    IAutoMovieImage
  >();
  const doubled: Set<string> = new Set<string>();
  for (const image of images) {
    if (!assets.has(image.id)) continue;
    const earlier: IAutoMovieImage | undefined = carried.get(image.id);
    if (earlier === undefined) carried.set(image.id, image);
    else if (earlier.data !== image.data) doubled.add(image.id);
  }
  for (const asset of assets) {
    const origin: string | null = carried.get(asset)?.data ?? null;
    const earlier: string | null | undefined = cache.origins.get(asset);
    if (earlier === undefined) cache.origins.set(asset, origin);
    else if (earlier !== origin) doubled.add(asset);
  }
  const textures: readonly THREE.Texture[] = await Promise.all(
    [...assets].map((asset: string): Promise<THREE.Texture> =>
      decodeTextureCacheAsset(cache, asset, carried.get(asset)),
    ),
  );
  for (const [i, asset] of [...assets].entries())
    if (doubled.has(asset)) setDrawFault(textures[i]!, {
      code: "texture-doubled",
      about: asset,
      message: `The texture "${asset}" is the first of several different images that have this name in one shot.`,
    });
}

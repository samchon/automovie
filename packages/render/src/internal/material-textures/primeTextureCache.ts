import { AutoMovieGeometryRenderTexture } from "@automovie/geometry";
import type {
  AutoMovieTextureBinding,
  IAutoMovieImage,
} from "@automovie/interface";
import type * as THREE from "three";

import type { ITextureCache } from "./ITextureCache";
import { assertTextureCacheLive } from "./assertTextureCacheLive";
import { decodeTextureCacheAsset } from "./decodeTextureCacheAsset";

/**
 * Decode every distinct asset the bindings name, at most once each.
 *
 * An id that names one of `images` decodes from those bytes; every other id
 * goes to the host loader. One id names one image for the whole shot, so a
 * second, different origin rejects before anything is decoded. A failed decode
 * rejects with every failed asset named.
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
  for (const image of images) {
    if (!assets.has(image.id)) continue;
    const earlier: IAutoMovieImage | undefined = carried.get(image.id);
    if (earlier !== undefined && earlier.data !== image.data)
      throw new Error(
        `Texture asset "${image.id}" names two different carried images.`,
      );
    carried.set(image.id, image);
  }
  for (const asset of assets) {
    const origin: string | null = carried.get(asset)?.data ?? null;
    const earlier: string | null | undefined = cache.origins.get(asset);
    if (earlier !== undefined && earlier !== origin)
      throw new Error(
        `Texture asset "${asset}" names different images in one shot.`,
      );
  }
  for (const asset of assets)
    cache.origins.set(asset, carried.get(asset)?.data ?? null);
  const settled: PromiseSettledResult<THREE.Texture>[] =
    await Promise.allSettled(
      [...assets].map((asset: string): Promise<THREE.Texture> =>
        decodeTextureCacheAsset(cache, asset, carried.get(asset)),
      ),
    );
  const failed: string[] = [...assets].filter(
    (_asset: string, index: number): boolean =>
      settled[index]!.status === "rejected",
  );
  if (failed.length !== 0)
    throw new Error(
      `Texture assets could not be decoded: ${failed.join(", ")}.`,
    );
  const edge: number | null = cache.textureEdge;
  if (edge === null) return;
  const long: string[] = [...assets].filter((asset: string): boolean => {
    const image: Partial<Record<"width" | "height", number>> | null | undefined =
      cache.sources.get(asset)!.image as
        | Partial<Record<"width" | "height", number>>
        | null
        | undefined;
    return Math.max(image?.width ?? 0, image?.height ?? 0) > edge;
  });
  if (long.length !== 0)
    throw new Error(
      `Texture assets are longer than the ${edge} pixels this renderer stores: ${long.join(", ")}.`,
    );
}

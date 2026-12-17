import type { IAutoMovieRenderTextureSource } from "@automovie/interface";
import type * as THREE from "three";

import type { ITextureCache } from "./ITextureCache";
import { assertTextureCacheLive } from "./assertTextureCacheLive";
import { readSceneTextureSource } from "./readSceneTextureSource";

/** Read each decoded original's upload facts, in decode order. */
export function describeTextureCacheSources(
  cache: ITextureCache,
): IAutoMovieRenderTextureSource[] {
  assertTextureCacheLive(cache);
  return [...cache.sources].map(
    (
      [asset, texture]: [string, THREE.Texture],
    ): IAutoMovieRenderTextureSource =>
      readSceneTextureSource(asset, texture),
  );
}

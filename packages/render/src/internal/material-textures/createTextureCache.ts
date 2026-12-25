import type * as THREE from "three";

import type { AutoMovieRenderTextureLoader } from "../../scene/material/AutoMovieRenderTextureLoader";
import type { ISharedTexture } from "./ISharedTexture";
import type { ITextureCache } from "./ITextureCache";

/**
 * An empty, live texture cache over one host-owned loader, which makes an image
 * longer than `textureEdge` pixels smaller when that is stated.
 */
export function createTextureCache(
  load: AutoMovieRenderTextureLoader,
  textureEdge: number | null = null,
): ITextureCache {
  return {
    load,
    textureEdge,
    pending: new Map<string, Promise<THREE.Texture>>(),
    sources: new Map<string, THREE.Texture>(),
    bytes: new Map<string, THREE.Texture>(),
    origins: new Map<string, string | null>(),
    issued: [],
    uncertainRetirements: new Set<THREE.Texture>(),
    shared: new Map<string, ISharedTexture[]>(),
    disposed: false,
    disposal: undefined,
  };
}

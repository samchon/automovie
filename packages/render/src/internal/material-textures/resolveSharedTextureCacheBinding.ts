import type { AutoMovieTextureBinding } from "@automovie/interface";
import type * as THREE from "three";

import type { ISharedTexture } from "./ISharedTexture";
import type { ITextureCache } from "./ITextureCache";
import { assertTextureCacheLive } from "./assertTextureCacheLive";
import { resolveTextureCacheBinding } from "./resolveTextureCacheBinding";
import { sameTextureBinding } from "./sameTextureBinding";

/**
 * Issue one wrapper per distinct object binding and share it among equal ones.
 *
 * Equal object bindings make `resolveMaterialTexture` write the same state onto
 * their wrapper. A bare asset-id binding takes its colour space from the slot
 * it fills, which it does not name, so it always receives a fresh wrapper.
 */
export function resolveSharedTextureCacheBinding(
  cache: ITextureCache,
  binding: AutoMovieTextureBinding,
): THREE.Texture {
  assertTextureCacheLive(cache);
  if (typeof binding === "string")
    return resolveTextureCacheBinding(cache, binding);
  const held: ISharedTexture[] = cache.shared.get(binding.asset) ?? [];
  const found: ISharedTexture | undefined = held.find(
    (entry: ISharedTexture): boolean =>
      sameTextureBinding(entry.binding, binding),
  );
  if (found !== undefined) return found.texture;
  const texture: THREE.Texture = resolveTextureCacheBinding(cache, binding);
  held.push({ binding: structuredClone(binding), texture });
  cache.shared.set(binding.asset, held);
  return texture;
}

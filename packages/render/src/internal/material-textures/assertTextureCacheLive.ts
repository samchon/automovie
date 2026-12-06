import type { ITextureCache } from "./ITextureCache";

/** Refuse work on a texture cache that has been disposed. */
export function assertTextureCacheLive(cache: ITextureCache): void {
  if (cache.disposed)
    throw new Error("This shot texture cache has already been disposed.");
}

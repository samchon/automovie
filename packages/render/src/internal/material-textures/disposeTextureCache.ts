import type { ITextureCache } from "./ITextureCache";
import { releaseTextureCache } from "./releaseTextureCache";

/**
 * Close the cache once and return the one completion every caller shares.
 */
export function disposeTextureCache(cache: ITextureCache): Promise<void> {
  if (cache.disposal !== undefined) return cache.disposal;
  cache.disposed = true;
  cache.disposal = releaseTextureCache(cache);
  return cache.disposal;
}

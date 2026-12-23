import type { ITextureExtent } from "./ITextureExtent";

/**
 * A source's positive two-dimensional extent, read through the size three
 * declares on it: a texture's or cube level's `width`/`height`, a compressed
 * level's or canvas's own fields. Manual history remains uncertified.
 */
export function extentOf(source: ITextureExtent): ITextureExtent | undefined {
  return source.width > 0 && source.height > 0
    ? { width: source.width, height: source.height }
    : undefined;
}

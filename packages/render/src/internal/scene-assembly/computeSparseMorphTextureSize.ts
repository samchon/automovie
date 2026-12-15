import { SPARSE_MORPH_MAX_TEXTURE_WIDTH } from "./SPARSE_MORPH_MAX_TEXTURE_WIDTH";

/**
 * Choose compact 2D texture dimensions for `texels` linear entries.
 *
 * Picking width near `ceil(sqrt(N))` keeps row-tail padding below 1% while
 * respecting the WebGL2 `MAX_TEXTURE_SIZE` width cap. Zero entries map to a
 * `1 x 1` sentinel.
 */
export function computeSparseMorphTextureSize(
  texels: number,
): readonly [number, number] {
  const count: number = Math.max(1, texels);
  const width: number = Math.min(
    SPARSE_MORPH_MAX_TEXTURE_WIDTH,
    Math.ceil(Math.sqrt(count)),
  );
  const height: number = Math.ceil(count / width);
  return [width, height];
}

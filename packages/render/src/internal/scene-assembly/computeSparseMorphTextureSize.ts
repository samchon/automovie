/**
 * Choose compact 2D texture dimensions for `texels` linear entries.
 *
 * Width `ceil(sqrt(N))` keeps row-tail padding below 1% and the longer side as
 * short as it can be, so a table that fits a device at all fits it in this
 * form. Zero entries map to a `1 x 1` sentinel.
 */
export function computeSparseMorphTextureSize(
  texels: number,
): readonly [number, number] {
  const count: number = Math.max(1, texels);
  const width: number = Math.ceil(Math.sqrt(count));
  const height: number = Math.ceil(count / width);
  return [width, height];
}

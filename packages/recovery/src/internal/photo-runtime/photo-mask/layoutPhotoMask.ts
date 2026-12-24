/**
 * The columns and rows of a mask of which only the number of values is known: the
 * whole rows whose proportions are nearest to those of the photo.
 *
 * @param aspect Width of the photo over its height.
 */
export function layoutPhotoMask(
  length: number,
  aspect: number,
): readonly [columns: number, rows: number] {
  let best: readonly [number, number] = [length, length > 0 ? 1 : 0];
  let least: number = Infinity;
  for (let side: number = 1; side * side <= length; ++side) {
    if (length % side !== 0) continue;
    for (const columns of [side, length / side]) {
      const rows: number = length / columns;
      const ratio: number = columns / rows / aspect;
      const distance: number = Math.max(ratio, 1 / ratio);
      if (distance < least) {
        least = distance;
        best = [columns, rows];
      }
    }
  }
  return best;
}

/**
 * Count subject pixels in the first isolated picture only up to `stopAt`,
 * stopping as soon as refinement becomes impossible.
 *
 * When `stopAt` is `OCCLUSION_SAMPLES.least`, reaching `stopAt` proves
 * `finer <= scale` for any positive integer `scale`, so further isolated pixels
 * cannot trigger a finer pass. When `scale + 1` already cannot fit the
 * renderer, `stopAt = 1` exits on the first non-zero pixel since refinement is
 * impossible regardless of count.
 */
export function countIsolatedSubjectPixels(
  isolated: ArrayLike<number>,
  stopAt: number,
): number {
  let found: number = 0;
  for (let at: number = 1; at < isolated.length; at += 4) {
    if (isolated[at] !== 0) {
      ++found;
      if (found >= stopAt) break;
    }
  }
  return found;
}

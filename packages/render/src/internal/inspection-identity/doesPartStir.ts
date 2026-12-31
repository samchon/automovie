/**
 * Whether a part is known to move between two instants.
 *
 * A part that stands alike at both may still have moved between them. Of one with an unknown
 * straying that is not known, so it does not count here and its layer is not told as checked.
 */
export function doesPartStir(moved: number, straying: number): boolean {
  return moved !== 0 || (straying > 0 && straying !== Infinity);
}

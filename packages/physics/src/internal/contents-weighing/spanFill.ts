/**
 * Find the rows whose mixture a room holds at a share.
 *
 * Before the first row and behind the last one that row counts alone. Of rows at one share the last counts.
 *
 * @param rows The contents at rising shares.
 * @returns The lower row, the upper one and the part of the upper one. Both are the same row, with a part of 0,
 *   where one row counts alone. `null` without rows.
 */
export function spanFill(
  rows: readonly { readonly share: number }[],
  share: number,
): readonly [below: number, above: number, way: number] | null {
  if (rows.length === 0) return null;
  let next: number = 0;
  let end: number = rows.length;
  while (next < end) {
    const middle: number = (next + end) >>> 1;
    if (rows[middle]!.share > share) end = middle;
    else next = middle + 1;
  }
  if (next === 0) return [0, 0, 0];
  if (next === rows.length) return [next - 1, next - 1, 0];
  const low: number = rows[next - 1]!.share;
  const way: number = (share - low) / (rows[next]!.share - low);
  if (way === 0) return [next - 1, next - 1, 0];
  return way === 1 ? [next, next, 0] : [next - 1, next, way];
}

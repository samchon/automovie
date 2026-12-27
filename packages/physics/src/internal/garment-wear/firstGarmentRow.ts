/**
 * Read the first row of a particle or corner. Advance only as far as the latest
 * request needs, remembering the first occurrence when a seam repeats a point.
 */
export function firstGarmentRow(
  rows: readonly number[],
): (
  point: number,
) => number {
  const first: number[] = [];
  let next: number = 0;
  return (point) => {
    while (first[point] === undefined && next < rows.length) {
      first[rows[next]!] ??= next;
      ++next;
    }
    return first[point] ?? -1;
  };
}

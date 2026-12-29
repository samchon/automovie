import type { IAutoMovieRigMaterial } from "@automovie/interface";

/** Greatest depth of one measured layer, without building a table for a single query. */
export function readLayerDepth(
  { rows, area: face, greatest }: IAutoMovieRigMaterial.IPressed,
  pressure: number,
  most: number = rows[rows.length - 1]!.force / face,
): number {
  // Locate the first pressure strictly beyond the load so a plateau yields its deepest row.
  let lo = 0;
  let hi = rows.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (rows[mid]!.force / face <= pressure) lo = mid + 1;
    else hi = mid;
  }
  const near = lo === 0 ? 0 : rows[lo - 1]!.depth;
  const from = lo === 0 ? 0 : rows[lo - 1]!.force / face;
  let depth = near;
  if (lo < rows.length) {
    const next = rows[lo]!;
    if (pressure !== from) depth += ((next.depth - near) * (pressure - from)) / (next.force / face - from);
  } else if (greatest > near) {
    const previous = rows[lo - 2];
    const before = previous ? previous.force / face : 0;
    const cap = most + ((most - before) / (near - (previous?.depth ?? 0))) * (greatest - near);
    if (pressure >= cap) depth = greatest;
    else if (pressure !== from) depth += ((greatest - near) * (pressure - from)) / (cap - from);
  }
  return depth;
}

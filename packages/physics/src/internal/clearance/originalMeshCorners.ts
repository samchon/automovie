import type { IIndexedCorners } from "./IIndexedCorners";

/**
 * Gather original vertices in leaf order. For a plane query skip corners
 * whose lower height exceeds the best upper height after both turn errors.
 */
export function originalMeshCorners(
  tree: IIndexedCorners,
  first: number,
  count: number,
  heights?: Float64Array,
  ceiling: number = Infinity,
): Float64Array {
  const { positions, indices } = tree.mesh!;
  const begin: number = 3 * first;
  const end: number = begin + 3 * count;
  let size: number = end - begin;
  if (heights)
    for (let i = begin; i < end; ++i)
      if (heights[6 * i]! > ceiling) --size;
  const points: Float64Array = new Float64Array(3 * size);
  let next: number = 0;
  for (let i = first; i < first + count; ++i) {
    const start: number = tree.source![i]!;
    for (let j = 0; j < 3; ++j) {
      if (heights && heights[6 * (3 * i + j)]! > ceiling) continue;
      const at: number = 3 * indices[start + j]!;
      for (let k = 0; k < 3; ++k) points[next++] = positions[at + k]!;
    }
  }
  return points;
}

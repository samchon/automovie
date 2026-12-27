import { TRIANGLE_RUN } from "./TRIANGLE_RUN";

/**
 * Bound every run of {@link TRIANGLE_RUN} drawn triangles in the space of the
 * geometry, as three minima and three maxima for each run.
 *
 * @returns Null when one run holds them all, whose box the geometry has itself.
 */
export function boundTriangleRuns(
  positions: ArrayLike<number>,
  indices: ArrayLike<number> | null,
  start: number,
  end: number,
): Float64Array | null {
  const step: number = 3 * TRIANGLE_RUN;
  const triangles: number = Math.floor((end - start) / 3);
  if (triangles <= TRIANGLE_RUN) return null;
  const boxes: Float64Array = new Float64Array(
    6 * Math.ceil(triangles / TRIANGLE_RUN),
  );
  const last: number = start + 3 * triangles;
  for (
    let from: number = start, at: number = 0;
    from < last;
    from += step, at += 6
  ) {
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    const to: number = Math.min(last, from + step);
    for (let i: number = from; i < to; ++i) {
      const vertex: number = 3 * (indices === null ? i : indices[i]!);
      const x: number = positions[vertex]!;
      const y: number = positions[vertex + 1]!;
      const z: number = positions[vertex + 2]!;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    boxes[at] = minX;
    boxes[at + 1] = minY;
    boxes[at + 2] = minZ;
    boxes[at + 3] = maxX;
    boxes[at + 4] = maxY;
    boxes[at + 5] = maxZ;
  }
  return boxes;
}

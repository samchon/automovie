/**
 * The normal at each point of some triangles, weighted by their areas, as x, y, z in
 * turn. A point without a triangle, or in folded ones that cancel out, has none.
 */
export function pointNormals(
  points: Float32Array,
  triangles: readonly number[],
): Float32Array {
  const sums: Float64Array = new Float64Array(points.length);
  for (let first: number = 0; first < triangles.length; first += 3) {
    const [a, b, c]: readonly number[] = [
      3 * triangles[first]!,
      3 * triangles[first + 1]!,
      3 * triangles[first + 2]!,
    ];
    const [ux, uy, uz]: readonly number[] = [0, 1, 2].map(
      (axis): number => points[b! + axis]! - points[a! + axis]!,
    );
    const [vx, vy, vz]: readonly number[] = [0, 1, 2].map(
      (axis): number => points[c! + axis]! - points[a! + axis]!,
    );
    const area: readonly number[] = [
      uy! * vz! - uz! * vy!,
      uz! * vx! - ux! * vz!,
      ux! * vy! - uy! * vx!,
    ];
    for (const corner of [a!, b!, c!])
      for (const axis of [0, 1, 2])
      sums[corner +
      axis]! +=
      area[axis]!;
  }
  const normals: Float32Array = new Float32Array(points.length);
  for (let at: number = 0; at < sums.length; at += 3) {
    const length: number = Math.hypot(sums[at]!, sums[at + 1]!, sums[at + 2]!);
    if (length > 0)
      for (const axis of [0, 1, 2])
      normals[at +
      axis] =
      sums[at +
      axis]! / length;
  }
  return normals;
}

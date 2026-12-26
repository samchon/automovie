/**
 * The normal at each point of some triangles, weighted by their areas, as x, y, z in
 * turn. A point without a triangle, or in folded ones that cancel out, has none.
 */
export function pointNormals(
  points: Float32Array,
  triangles: readonly number[],
): Float32Array {
  const sums: Float64Array = new Float64Array(points.length);
  for (let first: number = 0; first + 2 < triangles.length; first += 3) {
    const a: number = 3 * triangles[first]!;
    const b: number = 3 * triangles[first + 1]!;
    const c: number = 3 * triangles[first + 2]!;
    const ux: number = points[b]! - points[a]!;
    const uy: number = points[b + 1]! - points[a + 1]!;
    const uz: number = points[b + 2]! - points[a + 2]!;
    const vx: number = points[c]! - points[a]!;
    const vy: number = points[c + 1]! - points[a + 1]!;
    const vz: number = points[c + 2]! - points[a + 2]!;
    const x: number = uy * vz - uz * vy;
    const y: number = uz * vx - ux * vz;
    const z: number = ux * vy - uy * vx;
    for (let corner: number = 0; corner < 3; ++corner) {
      const at: number = 3 * triangles[first + corner]!;
      sums[at]! += x;
      sums[at + 1]! += y;
      sums[at + 2]! += z;
    }
  }
  const normals: Float32Array = new Float32Array(points.length);
  for (let at: number = 0; at < sums.length; at += 3) {
    // Products of the Float32 coordinates and their squared sums fit in binary64.
    const x: number = sums[at]!;
    const y: number = sums[at + 1]!;
    const z: number = sums[at + 2]!;
    const length: number = Math.sqrt(x * x + y * y + z * z);
    if (length === 0) continue;
    normals[at] = x / length;
    normals[at + 1] = y / length;
    normals[at + 2] = z / length;
  }
  return normals;
}

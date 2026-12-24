/**
 * Split triangles at the middles of their edges until no edge is longer than a length.
 *
 * @param triangles Nine numbers for each triangle.
 * @returns Corners, unit normal and area, 13 numbers for each triangle. A triangle without
 *   an area is left out.
 */
export function splitFaces(
  triangles: Float64Array,
  most: number,
): Float64Array {
  const out: number[] = [];
  function put(
    a: readonly number[],
    b: readonly number[],
    c: readonly number[],
  ): void {
    const edges: readonly number[] = [[a, b], [b, c], [c, a]].map(([p, q]) =>
      Math.sqrt((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2),
    );
    if (Math.max(...edges) > most) {
      const [d, e, f] = [[a, b], [b, c], [c, a]].map(([p, q]) =>
        p.map((value, axis) => (value + q[axis]) / 2),
      );
      put(a, d, f);
      put(d, b, e);
      put(f, e, c);
      put(d, e, f);
      return;
    }
    const [u, v] = [b, c].map((p) => p.map((value, axis) => value - a[axis]));
    const normal: readonly number[] = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const length: number = Math.sqrt(
      normal[0] ** 2 + normal[1] ** 2 + normal[2] ** 2,
    );
    if (length > 0)
      out.push(...a, ...b, ...c, ...normal.map((value) => value / length), length / 2);
  }
  for (let at: number = 0; at < triangles.length; at += 9)
    put([...triangles.subarray(at, at + 3)], [...triangles.subarray(at + 3, at + 6)], [...triangles.subarray(at + 6, at + 9)]);
  return Float64Array.from(out);
}

import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

/**
 * Close a round body about `+Y` with triangles, outward and counterclockwise.
 *
 * @param rings Radius and height of each ring from the lowest to the highest. A ring with
 *   the radius 0 is a point, and the first and the last one are closed by a flat lid.
 * @returns Nine numbers for each triangle.
 */
export function latheMesh(
  rings: readonly (readonly [radius: number, height: number])[],
  sides: number,
): Float64Array {
  const circle: readonly (readonly [number, number])[] = Array.from(
    { length: sides },
    (_, side) => {
      const angle: number = (2 * Math.PI * side) / sides;
      return [Math3.sin(angle), Math3.cos(angle)];
    },
  );
  const [first, last] = [rings[0], rings[rings.length - 1]];
  const closed: readonly (readonly [number, number])[] = [
    ...(first[0] > 0 ? [[0, first[1]] as const] : []),
    ...rings,
    ...(last[0] > 0 ? [[0, last[1]] as const] : []),
  ];
  const out: number[] = [];
  for (let ring: number = 0; ring + 1 < closed.length; ++ring) {
    const [[low, from], [high, to]] = [closed[ring], closed[ring + 1]];
    for (let side: number = 0; side < sides; ++side) {
      const [[x, z], [u, w]] = [circle[side], circle[(side + 1) % sides]];
      if (low > 0)
        out.push(low * x, from, low * z, low * u, from, low * w, high * u, to, high * w);
      if (high > 0)
        out.push(low * x, from, low * z, high * u, to, high * w, high * x, to, high * z);
    }
  }
  return Float64Array.from(out);
}

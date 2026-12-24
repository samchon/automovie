import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

/**
 * Integrate the inverse distance from a place over one triangle.
 *
 * Each edge gives its distance from the foot of the place times a logarithm, and the height of the place
 * times the solid angle of the triangle is taken off. It stays finite wherever the place lies, also on
 * the triangle itself.
 *
 * @param mesh Nine numbers for each triangle.
 * @param at Where the triangle begins in it.
 * @returns The unit normal times the integral, metres. All 0 for a triangle without an area.
 * @reference Werner and Scheeres, Exterior Gravitation of a Polyhedron Derived and Compared with
 *   Harmonic and Mascon Gravitation Representations of Asteroid 4769 Castalia, Celestial Mechanics and
 *   Dynamical Astronomy 65, 1997: the terms of the edges and of the faces.
 * @reference Van Oosterom and Strackee, The Solid Angle of a Plane Triangle, IEEE Transactions on
 *   Biomedical Engineering 30, 1983: the solid angle.
 */
export function integrateFaceDistance(
  mesh: Float64Array,
  at: number,
  x: number,
  y: number,
  z: number,
): [number, number, number] {
  type Point = readonly [number, number, number];
  const corners: readonly Point[] = [0, 3, 6].map(
    (k): Point => [mesh[at + k] - x, mesh[at + k + 1] - y, mesh[at + k + 2] - z],
  );
  const [a, b, c] = corners;
  const dot = (p: Point, q: Point): number => p[0] * q[0] +
    p[1] * q[1] +
    p[2] * q[2];
  const cross = (p: Point, q: Point): Point => [
    p[1] * q[2] - p[2] * q[1],
    p[2] * q[0] - p[0] * q[2],
    p[0] * q[1] - p[1] * q[0],
  ];
  const minus = (p: Point, q: Point): Point => [
    p[0] - q[0],
    p[1] - q[1],
    p[2] - q[2],
  ];
  const wide: Point = cross(minus(b, a), minus(c, a));
  const area: number = Math.sqrt(dot(wide, wide));
  if (area === 0) return [0, 0, 0];
  const normal: Point = [wide[0] / area, wide[1] / area, wide[2] / area];
  const [ra, rb, rc]: readonly number[] = corners.map((corner) =>
    Math.sqrt(dot(corner, corner)),
  );

  const turned: number = 2 *
    Math3.atan2(dot(a, cross(b, c)), ra * rb * rc + dot(a, b) * rc + dot(b, c) * ra + dot(c, a) * rb);
  let sum: number = -dot(a, normal) * turned;
  for (
    const [from, to, near, far] of
    [
      [a, b, ra, rb],
      [b, c, rb, rc],
      [c, a, rc, ra],
    ] as const
  ) {
    const edge: Point = minus(to, from);
    const length: number = Math.sqrt(dot(edge, edge));
    const rest: number = near + far - length;
    // On the line of the edge its distance is 0, and so is the product.
    if (rest > 0)
      sum += (dot(from, cross(edge, normal)) /
      length) * Math3.log((near + far + length) / rest);
  }
  return [sum * normal[0], sum * normal[1], sum * normal[2]];
}

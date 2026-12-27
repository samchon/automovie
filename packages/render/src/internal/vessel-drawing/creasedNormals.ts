import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Cosine of the angle from which two faces meet in an edge that is seen: 45 degrees. */
const CREASE: number = Math.SQRT1_2;

/**
 * Give each corner of loose triangles the mean normal of the faces that meet there, by
 * their areas. A face that leans further than a crease away from its own does not count.
 *
 * @param corners Nine numbers for each triangle, metres.
 * @returns Three numbers for each corner.
 */
export function creasedNormals(corners: ArrayLike<number>): Float32Array {
  const sizes: Float64Array = new Float64Array(corners.length / 9);
  const faces: (readonly number[])[] = [];
  /** The faces around each place, which is told apart to a micrometre. */
  const around: Map<string, number[]> = new Map();
  const places: string[] = [];
  for (let at: number = 0; at < corners.length; at += 9) {
    const [ax, ay, az, bx, by, bz]: readonly number[] = [0, 1, 2, 3, 4, 5].map(
      (one): number => corners[at + 3 + one]! - corners[at + (one % 3)]!,
    );
    const face: number = faces.push([
      ay! * bz! - az! * by!,
      az! * bx! - ax! * bz!,
      ax! * by! - ay! * bx!,
    ]) - 1;
    const normal: readonly number[] = faces[face]!;
    sizes[face] =
      AutoMovieGeometryMath.hypot(normal[0]!, normal[1]!, normal[2]!);
    for (const corner of [0, 3, 6]) {
      const place: string = [0, 1, 2].map(
        (axis): number => Math.round(corners[at + corner + axis]! * 1e6) + 0,
      ).join(" ");
      places.push(place);
      const those: number[] | undefined = around.get(place);
      if (those) those.push(face);
      else around.set(place, [face]);
    }
  }
  const normals: Float32Array = new Float32Array(corners.length);
  for (const [corner, place] of places.entries()) {
    const own: readonly number[] = faces[Math.floor(corner / 3)]!;
    const size: number = sizes[Math.floor(corner / 3)]!;
    const sum: number[] = [0, 0, 0];
    for (const face of around.get(place)!) {
      const other: readonly number[] = faces[face]!;
      const along: number = own[0]! * other[0]! +
        own[1]! * other[1]! +
        own[2]! * other[2]!;
      if (along < CREASE * size * sizes[face]!) continue;
      for (const axis of [0, 1, 2]) sum[axis]! += other[axis]!;
    }
    const length: number = AutoMovieGeometryMath.hypot(sum[0]!, sum[1]!, sum[2]!) ||
      1;
    for (const axis of [0, 1, 2])
      normals[3 * corner + axis] = sum[axis]! / length;
  }
  return normals;
}

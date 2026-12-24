import {
  AutoMovieGeometryVector3,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";

import type { IndexedClothMoment } from "../soft-body-contact/IndexedClothMoment";
import { readIndexedClothPoint } from "../soft-body-contact/readIndexedClothPoint";

const cross = AutoMovieGeometryVector3.cross;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * One separating axis shared by all stationary skin triangles against a
 * moving cloth face. The projections of both chord endpoints enclose every
 * intermediate barycentric point. Padding includes both chord deviations,
 * clearance, the support activation window and the arithmetic guard.
 */
export function prepareGarmentFaceSpan(
  moment: IndexedClothMoment,
  face: readonly number[],
  padding: number,
): ((skin: readonly number[]) => boolean) | null {
  const { position, predicted } = moment;
  const a = readIndexedClothPoint(predicted, face[0]!);
  const b = readIndexedClothPoint(predicted, face[1]!);
  const c = readIndexedClothPoint(predicted, face[2]!);
  const normal = cross(subtract(b, a), subtract(c, a));
  const size: number = Math.hypot(normal.x, normal.y, normal.z);
  // Subnormal or overflowed lengths cannot certify a unit projection.
  if (size < Number.MIN_VALUE / Number.EPSILON || Math3.overflowsBinary64(size))
    return null;
  const x: number = normal.x / size;
  const y: number = normal.y / size;
  const z: number = normal.z / size;
  function project(p: Float64Array, vertex: number): number {
    const i: number = 3 * vertex;
    return x * (p[i]! - a.x) + y * (p[i + 1]! - a.y) + z * (p[i + 2]! - a.z);
  }
  let low: number = 0;
  let high: number = 0;
  for (const vertex of face) {
    const start: number = project(position, vertex);
    const end: number = project(predicted, vertex);
    low = Math.min(low, start, end);
    high = Math.max(high, start, end);
  }
  low -= padding;
  high += padding;
  return (skin: readonly number[]): boolean => {
    const first: number = project(predicted, skin[0]!);
    if (first > high)
      return project(predicted, skin[1]!) > high &&
        project(predicted, skin[2]!) > high;
    return first < low &&
      project(predicted, skin[1]!) < low &&
      project(predicted, skin[2]!) < low;
  };
}

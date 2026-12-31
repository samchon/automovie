import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IFlightCase } from "./IFlightCase";
import { writeRoot } from "./writeRoot";

/**
 * Tell how far the roots of two states of a body lie apart at one second.
 *
 * @param one State about the centre of mass.
 * @param other Another one at the same second.
 * @returns The greater of both differences, as a multiple of `distance` or `angle`.
 */
export function measureApart(
  { body, distance, angle }: Pick<IFlightCase, "body" | "distance" | "angle">,
  second: number,
  one: Float64Array,
  other: Float64Array,
): number {
  const [a, b]: [Float64Array, Float64Array] = [writeRoot(body, second, one, 1), writeRoot(body, second, other, 1)];
  const attitude = (root: Float64Array): IAutoMovieQuaternion =>
    AutoMovieGeometryQuaternion.normalize({ x: root[3]!, y: root[4]!, z: root[5]!, w: root[6]! });
  const [dx, dy, dz]: [number, number, number] = [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
  const turned: number = AutoMovieGeometryVector3.length(
    AutoMovieGeometryRotationOperations.rotationVectorLog(AutoMovieGeometryQuaternion.multiply(attitude(a), AutoMovieGeometryQuaternion.inverse(attitude(b)))),
  );
  return Math.max(Math.sqrt(dx * dx + dy * dy + dz * dz) / distance, turned / angle);
}

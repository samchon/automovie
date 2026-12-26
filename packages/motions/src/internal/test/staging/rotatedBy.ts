import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/** The orientation of a body, a link or a solid that is turned about one axis, degrees by the right-hand rule. */
export function rotatedBy(axis: "x" | "y" | "z", degrees: number): IAutoMovieQuaternion {
  return AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 0, [axis]: 1 })(degrees);
}

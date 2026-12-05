import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { PREPARE_MOUNT_MATERIAL_SEAT_DATA_UP } from "./PREPARE_MOUNT_MATERIAL_SEAT_DATA_UP";
import type { SeatBox } from "./SeatBox";

/**
 * Match the actual upper face in the named front-edge frame.
 */
export function top(
  pose: IAutoMovieRigidTransform,
  shape: SeatBox,
  halfWidth: number,
  depth: number,
): boolean {
  // Only bound rounding in the composed rigid transform and the corner
  // projections. The named plane gains no clearance or physical thickness.
  const roundoff: number =
    64 *
    Number.EPSILON *
    Math.max(1, depth, halfWidth, AutoMovieEngineVector3.length(pose.position));
  if (
    AutoMovieEngineVector3.distance(
      AutoMovieEngineQuaternion.rotateVector(
        pose.rotation,
        PREPARE_MOUNT_MATERIAL_SEAT_DATA_UP,
      ),
      PREPARE_MOUNT_MATERIAL_SEAT_DATA_UP,
    ) > roundoff
  )
    return false;
  const half: IAutoMovieVector3 = shape.halfExtents;
  for (const x of [-half.x, half.x])
    for (const z of [-half.z, half.z]) {
      const corner: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        pose.position,
        AutoMovieEngineQuaternion.rotateVector(pose.rotation, {
          x,
          y: half.y,
          z,
        }),
      );
      if (
        Math.abs(corner.y) > roundoff ||
        Math.abs(Math.abs(corner.x) - halfWidth) > roundoff ||
        Math.min(Math.abs(corner.z), Math.abs(corner.z + depth)) > roundoff
      )
        return false;
    }
  return true;
}

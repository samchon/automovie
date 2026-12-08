import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPrepareMountSeatSolid } from "./IPrepareMountSeatSolid";
import { PREPARE_MOUNT_SEAT_BOX_AXES } from "./PREPARE_MOUNT_SEAT_BOX_AXES";

/**
 * A box's oriented feature axes, in the seat's material axes.
 */
export function boxFaces(
  part: IPrepareMountSeatSolid,
): readonly IAutoMovieVector3[] | undefined {
  if (part.shape.kind !== "box") return undefined;
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    part.pose.rotation,
    part.shape.transform.rotation,
  );
  return PREPARE_MOUNT_SEAT_BOX_AXES.map(
    (axis: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(turn, axis),
  );
}

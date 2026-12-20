import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assertSoftWearableQuaternion } from "./assertSoftWearableQuaternion";

const rotateVectorQuaternion = AutoMovieGeometryQuaternion.rotateVector;

/**
 * Prepare a local metre offset's world target: it validates a rigid world
 * placement, rotates the offset without scale, and allocates its translated
 * target.
 */
export function prepareSoftWearableLocalPoint(
  offset: IAutoMovieVector3,
): (
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieVector3 {
  return (
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieVector3 => {
    assertSoftWearableQuaternion(rotation, "moving subject rotation");
    const rotated: IAutoMovieVector3 = rotateVectorQuaternion(rotation, offset);
    return {
      x: position.x + rotated.x,
      y: position.y + rotated.y,
      z: position.z + rotated.z,
    };
  };
}

import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * World down in a toe's local rotation; none for a rig without the toe.
 */
export function toeDown(
  bone: IAutoMovieResolvedBone | undefined,
): IAutoMovieVector3 | undefined {
  return bone === undefined
    ? undefined
    : AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.inverse(bone.worldRotation),
        { x: 0, y: -1, z: 0 },
      );
}

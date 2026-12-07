import { AutoMovieEngineQuaternion } from "@automovie/engine";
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
    : AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(bone.worldRotation),
        { x: 0, y: -1, z: 0 },
      );
}

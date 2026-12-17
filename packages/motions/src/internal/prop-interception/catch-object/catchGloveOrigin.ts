import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Carry a wrist-local displacement from the palm to the worn pocket. */
export function catchGloveOrigin(
  palm: IAutoMovieMotionHumanArmTarget.IOrigin,
  pocket: IAutoMovieVector3 | undefined,
): IAutoMovieMotionHumanArmTarget.IOrigin {
  return pocket === undefined
    ? palm
    : {
        rotation: palm.rotation,
        point: AutoMovieCoreVector3.add(
          palm.point,
          AutoMovieCoreQuaternion.rotateVector(palm.rotation, pocket),
        ),
      };
}

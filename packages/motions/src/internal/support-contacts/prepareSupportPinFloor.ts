import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISupportPinFloor } from "./ISupportPinFloor";

/**
 * Read the pin and floor of a support interval's direct joint blend together.
 *
 * Evaluate at zero root height so the lowest collider gives the minimum
 * root height directly. Restore the original height only for the world pin.
 */
export function prepareSupportPinFloor(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  readBones: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones,
  minimum: (bones: IAutoMovieResolvedBones) => number,
): (posture: IAutoMovieMotionHumanPosture) => ISupportPinFloor {
  const index: number = AutoMovieCoreBoneIndex[target.bone];
  const offset: IAutoMovieVector3 = target.point ?? { x: 0, y: 0, z: 0 };
  return (posture: IAutoMovieMotionHumanPosture): ISupportPinFloor => {
    const bones: IAutoMovieResolvedBones = readBones({
      ...posture,
      root: { ...posture.root, y: 0 },
    });
    const bone: IAutoMovieResolvedBone = bones[index]!;
    const point: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      bone.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, offset),
    );
    return {
      point: { ...point, y: point.y + posture.root.y },
      floor: -minimum(bones),
    };
  };
}

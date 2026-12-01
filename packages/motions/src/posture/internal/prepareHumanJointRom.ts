import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";

/*
 * Read actual joint ROM overshoot during one synchronous evaluation whose
 * skeleton bone order and identities stay unchanged. Only each bone's first
 * matching record is shared; current constraints and angles are still read for
 * every score. A later evaluation creates a new reader.
 * Parameter body: The body with unchanged skeleton membership/order for this
 * evaluation.
 * Returns: A reader of a bone's clinical triple, degrees, returning the
 * original ROM overshoot in degrees, including its null/nonfinite cases.
 */
export function prepareHumanJointRom(
  body: IAutoMovieMotionHumanBody,
): (
  bone: AutoMovieHumanoidBone,
  angles: readonly [number, number, number],
) => number {
  return (
    bone: AutoMovieHumanoidBone,
    angles: readonly [number, number, number],
  ): number => {
    const joint: IAutoMovieJointPose = {
      bone,
      flexion: angles[0],
      abduction: angles[1],
      twist: angles[2],
    };
    return AutoMovieEngineKinematics.jointRomOvershoot(
      joint,
      AutoMovieEngineKinematics.getConstraint(bone, readHumanBone(body, bone)?.constraint ?? null),
    );
  };
}

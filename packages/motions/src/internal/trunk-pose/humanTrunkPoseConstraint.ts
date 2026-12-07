import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { readHumanBone } from "../body-kinematics/readHumanBone";

/**
 * A joint's range on this body's rig.
 */
export function humanTrunkPoseConstraint(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): IAutoMovieJointConstraint | null {
  return AutoMovieEngineKinematics.getConstraint(
    bone,
    readHumanBone(body, bone)?.constraint ?? null,
  );
}

import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";

/**
 * A root rotation's heading, pitch and roll, degrees, as `heading` composes
 * them.
 */
export function poseAngles(
  rotation: IAutoMovieQuaternion,
): Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> {
  const read: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> =
    humanPostureHeadingAngles(rotation);
  return { yaw: read.yaw, pitch: read.pitch, roll: read.roll };
}

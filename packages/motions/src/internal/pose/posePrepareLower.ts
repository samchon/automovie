import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareLowerHumanPosture } from "../body-kinematics/prepareLowerHumanPosture";

/**
 * Lower a posture's root straight down until every planted leg reaches its
 * goal with its knee bent at least a least flexion: a standing body bends
 * its knees rather than lift a planted foot, the root adjustment of
 * footskate cleanup (Kovar, Schreiner and Gleicher 2002).
 */
export function posePrepareLower(
  context: IAutoMovieMotionHumanActionContext,
  knee: (number) | undefined,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  return prepareLowerHumanPosture(context.body)(knee);
}

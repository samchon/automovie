import type {
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import type { TrajectoryHumanElbowPathLimb } from "./TrajectoryHumanElbowPathLimb";
import { prepareHumanArmPlayedWritten } from "../arm-contact-playback/prepareHumanArmPlayedWritten";
import { trajectoryHumanElbowPathSide } from "./trajectoryHumanElbowPathSide";

/*
 * The swivel and branch of the planned arm at a second, read in closed form
 * from the plan's posture with the arm written as the plan plays it
 * (`readHumanLimbSeed`).
 * Parameter body: The body.
 * Parameter limb: The arm.
 * Returns: Its seed at the plan's posture and the planned arm of a second; none
 * where the arm shows none.
 */
export function prepareTrajectoryHumanElbowPathSeed(
  body: IAutoMovieMotionHumanBody,
  limb: TrajectoryHumanElbowPathLimb,
): (
  posture: IAutoMovieMotionHumanPosture,
  arm: IAutoMovieMotionHumanArmTrajectory.IPlayed,
) => IAutoMovieSwivelSeed | null {
  const seed: ReturnType<typeof prepareReadHumanLimbSeed> =
    prepareReadHumanLimbSeed(body, limb);
  const written: ReturnType<typeof prepareHumanArmPlayedWritten> =
    prepareHumanArmPlayedWritten(trajectoryHumanElbowPathSide(limb));
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    arm: IAutoMovieMotionHumanArmTrajectory.IPlayed,
  ): IAutoMovieSwivelSeed | null =>
    seed(resolve(written(posture, arm, arm.digits)).pose);
}

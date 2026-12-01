import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanLimbChain } from "./humanLimbChain";

/*
 * The fit's own request for a limb toward a world goal.
 */
export function humanLimbRequest(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  limb: AutoMovieHumanLimb,
  goal: Pick<IAutoMovieHumanLimbGoal, "point" | "bend" | "rotation">,
): IAutoMovieFitChainToTargetProps {
  return {
    skeleton: body.skeleton,
    pose,
    chain: humanLimbChain(limb),
    target: goal.point,
    bend: goal.bend,
    ...(goal.rotation === undefined ? {} : { effectorRotation: goal.rotation }),
    topology: body.topology,
    jointAxes: AutoMovieEngineHumanoidJointAxes,
    restFrames: AutoMovieEngineHumanoidRestFrame,
  };
}

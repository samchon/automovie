import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import type { HumanLimbFitPolicy } from "./HumanLimbFitPolicy";
import { admitHumanLimbGoal } from "./admitHumanLimbGoal";
import { solveHumanLimbFit } from "./solveHumanLimbFit";
import { admitHumanLimbReach } from "./admitHumanLimbGoal";

/*
 * The limb fit an ordered refit applies (`refitHumanPosture`), the paired arms'
 * own fits (`HumanLimbPair`) and a leg probe (`HumanLegChain`), solved directly
 * by `solveHumanLimbFit` with no memory of earlier fits. The result shares the
 * records the fit leaves unchanged with the input pose, which every caller owns
 * or treats as immutable. A refit admits the whole pose once and tells each
 * of its limb fits so.
 * A goal with a coordinate that is not finite is refused before the solve
 * (`admitHumanLimbGoal`), and so is an exact goal past the limb's reach
 * (`admitHumanLimbGoal.reach`). The policy chooses the ordinary fit or the
 * owned continuous curve's current hinged correction (`solveHumanLimbFit`).
 */
export function applyHumanLimbFit(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  limb: AutoMovieHumanLimb,
  goal: IAutoMovieHumanLimbGoal,
  placed: readonly AutoMovieHumanSide[],
  rival?: IAutoMovieVector3,
  near?: IAutoMovieSwivelNear,
  resolution?: IAutoMoviePoseResolution.ISource,
  admitted: boolean = false,
  policy: HumanLimbFitPolicy = "ordinary",
  incumbent?: IAutoMovieSwivelSeed,
): IAutoMovieSeededChainFit {
  return solveHumanLimbFit({
    body,
    pose,
    limb,
    goal: admitHumanLimbReach(
      body,
      pose,
      limb,
      admitHumanLimbGoal(limb, goal),
    ),
    placed,
    rival,
    near,
    resolution,
    policy,
    frame: "root",
    admitted,
    incumbent,
  });
}

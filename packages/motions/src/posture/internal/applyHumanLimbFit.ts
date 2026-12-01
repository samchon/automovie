import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanLimbView } from "./HumanLimbView";
import { admitHumanLimbGoal } from "./admitHumanLimbGoal";
import { prepareHumanPoseResolution } from "./prepareHumanPoseResolution";
import { solveHumanLimbFit } from "./solveHumanLimbFit";

/*
 * The limb fit an ordered refit applies (`refitHumanPosture`), the paired arms'
 * own fits (`HumanLimbPair`) and a leg probe (`HumanLegChain`), solved directly
 * by `solveHumanLimbFit` with no memory of earlier fits. The result shares the
 * records the fit leaves unchanged with the input pose, which every caller owns
 * or treats as immutable. A refit passes the admission its limbs share
 * (`HumanLimbView.IAdmission`), so the whole pose is admitted once for them.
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
  resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
  admission?: HumanLimbView.IAdmission,
  policy: solveHumanLimbFit.Policy = "ordinary",
): IAutoMovieSeededChainFit {
  return solveHumanLimbFit(
    body,
    pose,
    limb,
    admitHumanLimbGoal.reach(body, pose, limb, admitHumanLimbGoal(limb, goal)),
    placed,
    rival,
    near,
    resolution,
    policy,
    admission,
  );
}


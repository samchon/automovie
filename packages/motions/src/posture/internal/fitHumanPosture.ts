import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { HumanDigitFit } from "./HumanDigitFit";
import type { IHumanPostureRoute } from "./IHumanPostureRoute";
import { prepareHumanPoseResolution } from "./prepareHumanPoseResolution";
import { refitHumanPosture } from "./refitHumanPosture";
import { selectHumanPostureGoals } from "./selectHumanPostureGoals";

/*
 * Fit an assembly's limb goals in order, then its digits. The assembly's
 * records are shared with the result where the fits leave them, and never
 * written. To fit other goals on the same assembly, give it those goals as its
 * `limbs`, turned into the world (`turnHumanPosture`).
 * Parameter body: The performer's body.
 * Parameter assembled: The assembly; left unchanged.
 * Parameter near: Each limb's nearby fit to continue.
 * Parameter resolution: Optional FK reader or getter of the same synchronous
 * evaluation.
 * Parameter requested: The bones demanded; absent, all. A demand with no nearby
 * fit leaves the goals no demanded bone depends on unfitted.
 * Parameter route: How the limbs are solved; a base-free assembly by the
 * ordinary fit when absent.
 * Returns: The pose with the goals and digits fitted, and each fitted limb's
 * seed and value.
 */
export function fitHumanPosture(
  body: IAutoMovieMotionHumanBody,
  assembled: IAutoMovieMotionHumanPosture.IAssembled,
  near: IAutoMovieMotionHumanResolveHumanPosture.INear = {},
  resolution?: IAutoMoviePoseResolution.ISource,
  requested?: ReadonlySet<AutoMovieHumanoidBone>,
  route: IHumanPostureRoute = { assembled: true },
): IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
  const posture: IAutoMovieMotionHumanPosture = {
    ...assembled.posture,
    limbs: assembled.limbs,
  };
  const read: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(resolution);
  const limbs: IAutoMovieMotionHumanPosture["limbs"] =
    requested === undefined || Object.keys(near).length !== 0
      ? posture.limbs
      : selectHumanPostureGoals(body, posture, requested);
  const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    refitHumanPosture(body, assembled.pose, limbs, near, read, route);
  return {
    ...solved,
    pose: HumanDigitFit.fitted(
      body,
      solved.pose,
      posture.digits,
      read,
      requested,
    ),
  };
}

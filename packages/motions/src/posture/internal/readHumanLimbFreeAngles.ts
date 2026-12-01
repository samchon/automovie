import {
  AutoMovieEngineMotionKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { readHumanLimbRequest } from "./readHumanLimbRequest";

/*
 * The limb's joint angles at a swivel and branch before the range of motion
 * applies (`AutoMovieEngineMotionKinematics.fitHingedChainAtFree`: Tolani,
 * Goswami and Badler's theta_1 to
 * theta_7), with no placement: the request is a placement's own (`prepareHumanLimbAt`). A left limb is read
 * as the right limb of its mirror image, so its angles are that right limb's,
 * read against the right bone's range (the ranges are mirror images).
 * Parameter body: The performer's body.
 * Parameter pose: The pose before the limb is placed.
 * Parameter limb: The limb.
 * Parameter goal: Its goal, attached or not; its point is the end joint's target
 * and its rotation, if any, the end joint's.
 * Parameter swivel: The swivel, degrees, in the fit's seed frame (a left limb's
 * in its mirror image).
 * Parameter branch: The bend branch, 0 or 1.
 * Returns: The angles, clinical degrees, in the fit's frame; null for a chain
 * that is not hinged or is degenerate.
 */
export function readHumanLimbFreeAngles(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  limb: AutoMovieHumanLimb,
  goal: IAutoMovieHumanLimbGoal,
  swivel: number,
  branch: number,
): AutoMovieEngineMotionKinematics.IHingedChainFreeFit | null {
  return AutoMovieEngineMotionKinematics.fitHingedChainAtFree(
    readHumanLimbRequest(body, pose, limb, goal).request,
    swivel,
    branch,
  );
}

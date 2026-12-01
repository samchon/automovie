import type { AutoMovieHumanoidBone, IAutoMovieChainBone, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanJacobian, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { readHumanJacobian } from "./readHumanJacobian";

/*
 * The motions of variables on a posed body.
 * Parameter body: The body.
 * Parameter posture: The posture posed, written by its joint angles alone.
 * Parameter bones: Its resolved bones.
 * Parameter variables: The variables.
 * Returns: One motion per variable, in their order.
 */
export function HumanJacobian(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieChainBone>,
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
): IAutoMovieMotionHumanJacobian.IMotion[] {
  return readHumanJacobian(body, posture, bones, variables).motions;
}

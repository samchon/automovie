import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { humanPostureRawFree } from "./humanPostureRawFree";

/*
 * Whether the posture lies in the raw proof domain: no digit goals and only
 * free leg goals.
 */
export function humanPostureRawEligible(posture: IAutoMovieMotionHumanPosture): boolean {
  if (posture.digits !== undefined) return false;
  for (const [limb, goal] of Object.entries(posture.limbs))
    if (
      (limb !== "leftLeg" && limb !== "rightLeg") ||
      goal === undefined ||
      !humanPostureRawFree(goal)
    )
      return false;
  return true;
}

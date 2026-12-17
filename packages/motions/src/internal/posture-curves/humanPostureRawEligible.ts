import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanPostureRawFree } from "../body-kinematics/humanPostureRawFree";

/**
 * Whether the posture lies in the raw proof domain: no digit goals and only
 * free leg goals.
 */
export function humanPostureRawEligible(
  posture: IAutoMovieMotionHumanPosture,
): boolean {
  if (posture.digits !== undefined) return false;
  if ("leftArm" in posture.limbs || "rightArm" in posture.limbs) return false;
  return Object.values(posture.limbs).every(
    (goal): boolean => goal !== undefined && humanPostureRawFree(goal),
  );
}

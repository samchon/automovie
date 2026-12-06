import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "../../body-kinematics/HUMAN_POSTURE_LIMBS";

/**
 * Goals without the limbs another set places.
 */
export function omitted(
  goals: IAutoMovieMotionHumanPosture["limbs"],
  by: IAutoMovieMotionHumanPosture["limbs"],
): IAutoMovieMotionHumanPosture["limbs"] {
  const out: IAutoMovieMotionHumanPosture["limbs"] = {};
  for (const limb of HUMAN_POSTURE_LIMBS)
    if (goals[limb] !== undefined && by[limb] === undefined)
      out[limb] = goals[limb];
  return out;
}

import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "./HUMAN_POSTURE_LIMBS";

/*
 * A posture's limb goals without some limbs, whose joints are written instead.
 */
export function omitHumanLimbs(
  goals: IAutoMovieMotionHumanPosture["limbs"],
  omitted: readonly AutoMovieHumanLimb[],
): IAutoMovieMotionHumanPosture["limbs"] {
  const kept: IAutoMovieMotionHumanPosture["limbs"] = {};
  for (const limb of HUMAN_POSTURE_LIMBS)
    if (goals[limb] !== undefined && !omitted.includes(limb))
      kept[limb] = goals[limb];
  return kept;
}

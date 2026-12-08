import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "../../body-kinematics/HUMAN_POSTURE_LIMBS";

/**
 * Whether a set of goals holds none.
 */
export function none(goals: IAutoMovieMotionHumanPosture["limbs"]): boolean {
  return HUMAN_POSTURE_LIMBS.every(
    (limb: AutoMovieHumanLimb): boolean => goals[limb] === undefined,
  );
}

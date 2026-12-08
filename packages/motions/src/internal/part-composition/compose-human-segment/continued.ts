import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "../../body-kinematics/HUMAN_POSTURE_LIMBS";

/**
 * The seeds of a nearby second's fits, continued to its tolerance.
 */
export function continued(
  seeds: IAutoMovieMotionHumanComposed.Seeds | undefined,
  tolerance: number,
): IAutoMovieMotionHumanResolveHumanPosture.INear {
  const out: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> = {};
  for (const limb of HUMAN_POSTURE_LIMBS) {
    const seed: IAutoMovieSwivelSeed | null | undefined = seeds?.[limb];
    if (seed !== undefined && seed !== null) out[limb] = { ...seed, tolerance };
  }
  return out;
}

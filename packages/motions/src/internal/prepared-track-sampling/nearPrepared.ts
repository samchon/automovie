import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { NEAR_PREPARED_LIMBS } from "./NEAR_PREPARED_LIMBS";

/**
 * The seeds just shown as a planted refit's: an arm's placed, a leg's
 * continued.
 */
export function nearPrepared(
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"],
): IAutoMovieMotionHumanResolveHumanPosture.INear {
  const out: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> = {};
  for (const { limb, prescribed } of NEAR_PREPARED_LIMBS) {
    const seed: IAutoMovieSwivelSeed | null | undefined = seeds[limb];
    if (seed !== undefined && seed !== null)
      out[limb] = {
        ...seed,
        tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
        ...prescribed,
      };
  }
  return out;
}

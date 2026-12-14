import { AutoMovieCoreHingedArmSwivel } from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanComposed,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

/**
 * A limb's own shown fit, prescribed for an arm; none where it has none.
 */
export function placedAt(
  seeds: IAutoMovieMotionHumanComposed.Seeds,
  limb: AutoMovieHumanLimb,
): IAutoMovieSwivelNear | undefined {
  const seed: IAutoMovieSwivelSeed | null | undefined = seeds[limb];
  return seed === undefined || seed === null
    ? undefined
    : {
        ...seed,
        tolerance: AutoMovieCoreHingedArmSwivel.RESOLUTION,
        ...(limb === "leftLeg" || limb === "rightLeg"
          ? {}
          : { prescribed: true }),
      };
}

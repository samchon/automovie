import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

/**
 * The seeds just shown as a planted refit's: an arm's placed, a leg's
 * continued.
 */
export function nearPrepared(
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"],
): IAutoMovieMotionHumanResolveHumanPosture.INear {
  const out: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> = {};
  for (const { limb, prescribed } of LIMBS) {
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

/**
 * The limbs, an arm's placed at its seed.
 */
const LIMBS: readonly {
  limb: AutoMovieHumanLimb;
  prescribed: Pick<IAutoMovieSwivelNear, "prescribed">;
}[] = [
  { limb: "leftArm", prescribed: { prescribed: true } },
  { limb: "rightArm", prescribed: { prescribed: true } },
  { limb: "leftLeg", prescribed: {} },
  { limb: "rightLeg", prescribed: {} },
];

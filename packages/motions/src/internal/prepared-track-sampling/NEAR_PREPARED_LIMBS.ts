import type {
  AutoMovieHumanLimb,
  IAutoMovieSwivelNear,
} from "@automovie/interface";

/**
 * The limbs, an arm's placed at its seed.
 */
export const NEAR_PREPARED_LIMBS: readonly {
  limb: AutoMovieHumanLimb;
  prescribed: Pick<IAutoMovieSwivelNear, "prescribed">;
}[] = [
  { limb: "leftArm", prescribed: { prescribed: true } },
  { limb: "rightArm", prescribed: { prescribed: true } },
  { limb: "leftLeg", prescribed: {} },
  { limb: "rightLeg", prescribed: {} },
];

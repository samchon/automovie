import type {
  AutoMovieHumanLimb,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

/** A free curve knot's leg: its anchored seed and the turn its swivel unwraps by. */
export interface IHumanFreeCurveSeedLeg {
  /** The leg. */
  limb: AutoMovieHumanLimb;

  /** The knot's own seed for the leg. */
  seed: IAutoMovieSwivelSeed;

  /** The whole turns the trajectory's unwrapped swivel adds to the seed's, degrees. */
  turn: number;
}

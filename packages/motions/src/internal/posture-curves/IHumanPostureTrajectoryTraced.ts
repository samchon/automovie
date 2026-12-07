import type { AutoMovieHumanLimb } from "@automovie/interface";

/**
 * Where a limb every knot sets stands among a posture trajectory's
 * coordinates.
 */
export interface IHumanPostureTrajectoryTraced {
  /** The limb. */
  limb: AutoMovieHumanLimb;

  /** Index of its goal point's first coordinate. */
  point: number;

  /** Index of its bend point's first coordinate. */
  bend: number;

  /** Index of its contact point's first coordinate, when every knot sets one. */
  contact: number | undefined;

  /** Index of its rotation's first component, when every knot sets one. */
  turn: number | undefined;
}

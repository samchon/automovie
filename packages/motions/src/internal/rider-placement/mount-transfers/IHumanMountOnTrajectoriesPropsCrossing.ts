import type { AutoMovieHumanSide } from "@automovie/interface";

/** The `crossing` of `IProps`. */
export interface IHumanMountOnTrajectoriesPropsCrossing {
  /**
   * The side of the crossing thigh and the hand that rests on it.
   */
  side: AutoMovieHumanSide;

  /**
   * The second the far foot lands on its stirrup.
   */
  landing: number;
}

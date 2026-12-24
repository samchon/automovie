import type { ILooseRelation } from "./ILooseRelation";

/** A bound that a pose has passed. */
export interface ILooseBound {
  /** The coordinate in whose unit it counts. */
  readonly coordinate: number;

  /** By how much it is passed, above 0. */
  readonly past: number;

  /** Change of that for one unit of each coordinate, also of itself. */
  readonly slopes: readonly ILooseRelation.ISlope[];
}

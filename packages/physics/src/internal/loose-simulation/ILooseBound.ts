import type { ILooseRelation } from "./ILooseRelation";

/** A bound that a pose has passed. */
export interface ILooseBound {
  /** The coordinate in whose unit it counts. */
  readonly coordinate: number;

  /** By how much it is passed: above 0, and of either sign where both of its sides are one value. */
  readonly past: number;

  /** Whether both of its sides are one value, so that it binds at every pose. */
  readonly both?: true;

  /** The coordinate that alone feels its push, where something else bears that. Absent, all of them feel it. */
  readonly held?: number;

  /** Change of that for one unit of each coordinate, also of itself. */
  readonly slopes: readonly ILooseRelation.ISlope[];
}

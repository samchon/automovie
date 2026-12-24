import type { IImpactShare } from "./IImpactShare";

/** All rows in which bodies push each other at one second. */
export interface IImpactSystem {
  /** The sides of each row that are bodies. */
  readonly rows: readonly (readonly IImpactShare[])[];

  /** Speed along row `l` that a unit push along row `k` causes, at `l size + k`. */
  readonly inverse: Float64Array;

  /** Present speed along each row, metres or radians per second. */
  readonly speeds: Float64Array;

  /** Greatest term that entered each speed. What rounding leaves of 0 is a share of it. */
  readonly scales: Float64Array;
}

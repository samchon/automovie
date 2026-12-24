import type { IMetaballProbe } from "./IMetaballProbe";

/** What a field of balls is measured against. */
export interface IMetaballObjective {
  /** Samples of the surface, whose weights add up to one. */
  probes: readonly IMetaballProbe[];

  /**
   * Distance that costs one unit, in metres.
   *
   * @exclusiveMinimum 0
   */
  tolerance: number;

  /** Largest distance an inner sample may have, in metres. */
  bound: number;

  /** Stated hardness of every ball, or `null` to fit it. */
  hardness: number | null;
}

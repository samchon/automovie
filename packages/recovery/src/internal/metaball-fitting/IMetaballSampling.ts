import type { IMetaballProbe } from "./IMetaballProbe";

/** Probes of one surface and the part of it that has none. */
export interface IMetaballSampling {
  /** Probes whose weights add up to one. */
  probes: IMetaballProbe[];

  /** Fraction of the sampled area without a wall behind it, from 0 to 1. */
  skipped: number;
}

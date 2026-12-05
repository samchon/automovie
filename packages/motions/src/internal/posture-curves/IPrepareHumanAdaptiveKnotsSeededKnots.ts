import type { IPrepareHumanAdaptiveKnotsKnots } from "./IPrepareHumanAdaptiveKnotsKnots";

/**
 * Seeded knots, each with its payload.
 */
export interface IPrepareHumanAdaptiveKnotsSeededKnots<
  T,
> extends IPrepareHumanAdaptiveKnotsKnots {
  /**
   * Each knot's payload.
   */
  payloads: readonly T[];
}

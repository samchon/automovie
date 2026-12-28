import type {
  IAutoMovieRecoveryCoefficientOverride,
} from "./IAutoMovieRecoveryCoefficientOverride";

/**
 * Provenance of coefficient overrides. The original observation reports stay
 * attached and are never rewritten for the overrides.
 */
export interface IAutoMovieRecoveryCoefficientPublication {
  /** Producer source revision for this coefficient publication. */
  sourceCommit: string;

  /** Per-curve numerical estimates belonging to the override publication. */
  overrides: readonly IAutoMovieRecoveryCoefficientOverride[];
}

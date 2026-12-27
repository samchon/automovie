import type {
  IAutoMovieRecoverySupportGeneration,
} from "./IAutoMovieRecoverySupportGeneration";

/**
 * Convex-support realization metrics with the ruled-face interpolation
 * tolerance. These extend the counts and boundary defect already recorded for
 * generation. Events and active planes are found by binary64 calculation.
 */
export interface IAutoMovieRecoverySupportRealizationMetrics extends IAutoMovieRecoverySupportGeneration {
  /**
   * Requested metre bound used to plan ruled-face interpolation within the
   * numerical event partition. Event isolation, boundary roundoff and source
   * fitting have separate error scopes.
   */
  faceChordBoundMeters: number;
}

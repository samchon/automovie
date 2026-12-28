import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type {
  IAutoMovieRecoveryChartBoxSolve,
} from "./IAutoMovieRecoveryChartBoxSolve";

/** Callable solution and millimetre control reconstruction for a prepared fit. */

export namespace IAutoMovieRecoveryChartFitSolve {
  /**
   * The box-constrained solution of a prepared fit and its reconstructed
   * millimetre controls.
   */
  export interface IResult {
    /** Lower componentwise bounds in normalized independent-control coordinates. */
    lo: [number, number, number];

    /** Upper componentwise bounds in normalized independent-control coordinates. */
    hi: [number, number, number];

    /**
     * Complete sparse box solve result before physical coefficient
     * reconstruction.
     */
    solved: IAutoMovieRecoveryChartBoxSolve.IResult;

    /** Best feasible normalized three-axis values in independent-slot order. */
    x: Float64Array;

    /** Number of projected proposals reported by the box solver. */
    iterations: number;

    /**
     * Original normalized projected-gradient infinity norm at the returned
     * values.
     */
    projectedGradient: number;

    /** Stated threshold of that norm, or the one derived from the tolerance. */
    gradientTolerance: number;

    /** Reconstructed millimetre controls in original registry order. */
    controls: Readonly<AutoMovieVector3Tuple>[];

    /**
     * Largest dependent-control excursion outside the original physical
     * enclosure, in millimetres.
     */
    dependentEnclosureViolationMm: number;
  }
}

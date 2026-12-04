import type {
  IAutoMoviePolylineFit,
  IAutoMoviePolylineFitInput,
} from "@automovie/interface";
import { fitRecoveryBezierPolyline } from "../internal/polyline-fitting/fitRecoveryBezierPolyline";

/** Fits ordered physical observations with adaptive tangent-constrained cubics. */
export namespace AutoMovieRecoveryBezierFit {
  /**
   * Fits a millimetre polyline within a finite tolerance and safe-integer span
   * budget.
   *
   * Supply at least two finite points for an open path or three for a closed
   * path. Omit the repeated closing point. Consecutive points must differ, and
   * each corner must address an observation by its integer index. Declared
   * corners keep independent tangents. Adaptive joins share tangent direction,
   * with derivative magnitude governed by their physical span widths.
   *
   * `polylineUpperEstimateMm` bounds the evaluated correspondence to the input
   * chords in the fitted chart. A returned two-point span can exceed tolerance,
   * which sets `toleranceMet` to false. Invalid or unresolved inputs and span
   * exhaustion throw. The optional observer receives each accepted span's
   * zero-based index, inclusive source range and copied local parameters as it
   * is found, including accepted spans before a subsequent failure.
   */
  export function fit(
    input: IAutoMoviePolylineFitInput,
    observeCorrespondence?: (
      span: number,
      first: number,
      last: number,
      parameters: readonly number[],
    ) => void,
  ): IAutoMoviePolylineFit {
    return fitRecoveryBezierPolyline(input, observeCorrespondence);
  }
}

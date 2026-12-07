import type {
  IAutoMoviePolylineFit,
  IAutoMoviePolylineFitInput,
} from "@automovie/interface";

import { fitRecoveryBezierPolyline } from "../internal/polyline-fitting/fitRecoveryBezierPolyline";

/** Fits ordered physical observations with adaptive tangent-constrained cubics. */
export namespace AutoMovieRecoveryBezierFit {
  /**
   * Fits a millimetre polyline within tolerance and a span budget.
   *
   * Supply at least two points for an open path or three for a closed path.
   * Omit a repeated closing point and keep neighbours distinct. Corner indices
   * allow independent tangents. Adaptive joins share tangent direction.
   *
   * `polylineUpperEstimateMm` bounds correspondence to the source chords. A
   * two-point span may leave `toleranceMet` false. The observer receives
   * accepted spans immediately, even before a later failure.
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

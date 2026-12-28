import type {
  IAutoMoviePolylineFit,
  IAutoMoviePolylineFitInput,
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../internal/contracts";

import { fitRecoveryBezierPolyline } from "../internal/polyline-fitting/fitRecoveryBezierPolyline";

/**
 * Fits ordered physical observations with adaptive tangent-constrained cubics.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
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
  ): IAutoMovieResult<
    IAutoMoviePolylineFit,
    IAutoMovieRecoveryError.IAdmission | IAutoMovieRecoveryError.IUndecided,
    IAutoMoviePolylineFit | null
  > {
    return fitRecoveryBezierPolyline(input, observeCorrespondence);
  }
}

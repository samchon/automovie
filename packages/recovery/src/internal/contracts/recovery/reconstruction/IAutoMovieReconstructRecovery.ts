import type {
  AutoMovieRecoveryCurveData,
} from "../curve/AutoMovieRecoveryCurveData";
import type {
  IAutoMovieRecoveryAnalyticRealization,
} from "./IAutoMovieRecoveryAnalyticRealization";
import type {
  IAutoMovieRecoveryTensorFamiliesInput,
} from "./IAutoMovieRecoveryTensorFamiliesInput";

/**
 * Callable source-independent reconstruction from saved curve and domain
 * coefficients.
 */

export namespace IAutoMovieReconstructRecovery {
  /** Controls of one reconstruction call. */
  export interface IOptions {
    /**
     * Previously realized analytic result to reuse for this reconstruction
     * call.
     */
    analytic?: IAutoMovieRecoveryAnalyticRealization;
  }

  /**
   * A saved cubic bundle to reconstruct: Bernstein tensor families, or the same
   * bundle in Hermite form, converted with its saved phase widths.
   */
  export type IModelInput =
    | IAutoMovieRecoveryTensorFamiliesInput
    | AutoMovieRecoveryCurveData<
        IAutoMovieRecoveryTensorFamiliesInput,
        "hermite"
      >;
}

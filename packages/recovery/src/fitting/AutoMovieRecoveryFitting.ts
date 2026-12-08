import type {
  IAutoMovieRecoveryImageFit,
  IAutoMovieRecoveryImageFitPolicy,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoverySupportFit,
  IAutoMovieRecoverySupportFitPolicy,
} from "@automovie/interface";

import {
  fitRecoveryImageLoft,
} from "../internal/image-loft-fitting/fitRecoveryImageLoft";
import {
  fitRecoveryImageSupportLoft,
} from "../internal/image-loft-fitting/fitRecoveryImageSupportLoft";

/** Fits measured image supports to saved lateral loft recipes. */
export namespace AutoMovieRecoveryFitting {
  /**
   * Fits aligned elliptical sections to calibrated silhouette support.
   *
   * Use at least three separated squared support directions with a common
   * measured height interval. Saves the first qualifying cubic spline in
   * metres. A fit returns `partial` because the ellipse prior covers the
   * lateral surface only. Admission, budget, cancellation and callback failures
   * retain diagnostics.
   */
  export function fitImageLoft(
    observation: IAutoMovieRecoveryImageObservation,
    policy: IAutoMovieRecoveryImageFitPolicy,
    options: IAutoMovieRecoveryOptions = undefined!,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryImageFit> {
    return fitRecoveryImageLoft(observation, policy, options);
  }

  /**
   * Fits continuous convex profiles to calibrated image envelopes.
   *
   * Each view contributes two oriented supports over the common measured height
   * interval. Engine controls qualify generated boundary changes. A fit returns
   * `partial` in metres. Hidden concavity, caps and interior remain unresolved.
   * Enclosure depends on calibration and segmentation.
   */
  export function fitSupportLoft(
    observation: IAutoMovieRecoveryImageObservation,
    policy: IAutoMovieRecoverySupportFitPolicy,
    options: IAutoMovieRecoveryOptions = undefined!,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoverySupportFit> {
    return fitRecoveryImageSupportLoft(observation, policy, options);
  }
}

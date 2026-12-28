import type {
  IAutoMovieRecoveryHull,
  IAutoMovieRecoveryHullInput,
  IAutoMovieRecoveryImageFit,
  IAutoMovieRecoveryImageFitPolicy,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoverySupportFit,
  IAutoMovieRecoverySupportFitPolicy,
} from "../internal/contracts";

import {
  fitRecoveryImageLoft,
} from "../internal/image-loft-fitting/fitRecoveryImageLoft";
import {
  fitRecoveryImageSupportLoft,
} from "../internal/image-loft-fitting/fitRecoveryImageSupportLoft";
import { carveRecoveryHull } from "../internal/silhouette-hull/carveRecoveryHull";

/**
 * Recovers bodies from silhouettes.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryFitting {
  /**
   * Carves the body that all silhouettes of an object allow.
   *
   * Use this first: the object may have any shape, with parts and holes, and the
   * cameras may be pinhole or parallel in any pose. The closed triangles in
   * millimetres go to the observation of a mesh like any other. The object lies
   * inside the body, and a hollow that no silhouette shows is filled. Views that
   * cannot be read, a widened spacing and a body cut by the stated box are named
   * beside the result.
   */
  export function carveHull(
    input: IAutoMovieRecoveryHullInput,
    options: IAutoMovieRecoveryOptions = undefined!,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryHull> {
    return carveRecoveryHull(input, options);
  }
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
   * `partial` in metres. Hidden concavity, caps and interior remain undecided.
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

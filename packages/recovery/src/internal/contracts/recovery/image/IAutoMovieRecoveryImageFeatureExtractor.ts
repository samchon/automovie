import type { IAutoMovieResult } from "@automovie/interface";

import type {
  IAutoMovieRecoveryError,
} from "../../errors/IAutoMovieRecoveryError";
import type {
  IAutoMovieRecoveryCameraBudget,
} from "../camera/IAutoMovieRecoveryCameraBudget";
import type {
  IAutoMovieRecoveryCameraPolicy,
} from "../camera/IAutoMovieRecoveryCameraPolicy";
import type {
  IAutoMovieRecoveryCameraView,
} from "../camera/IAutoMovieRecoveryCameraView";
import type {
  IAutoMovieRecoveryImageFeaturesExtraction,
} from "./IAutoMovieRecoveryImageFeaturesExtraction";

/**
 * A way to observe features in one picture. A production can supply its own,
 * such as a trained detector or features measured beforehand.
 *
 * Distances between descriptors of two different extractors mean nothing, so
 * all views of one estimate use the same one.
 */
export interface IAutoMovieRecoveryImageFeatureExtractor {
  /** Name of the method, with its version if results depend on it. */
  readonly id: string;

  /**
   * Number of components in every descriptor.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly length: number;

  /**
   * Observe one admitted view. Positions are in the picture's own pixels, with
   * integers at pixel centres. Keep the picture unchanged, and give the same
   * features for the same picture.
   *
   * @param budgetPath Address of the budget in the caller's input, which a
   *   refusal names.
   */
  extract(
    view: IAutoMovieRecoveryCameraView,
    policy: IAutoMovieRecoveryCameraPolicy,
    budget: IAutoMovieRecoveryCameraBudget,
    budgetPath: string,
  ): IAutoMovieResult<
    IAutoMovieRecoveryImageFeaturesExtraction.IResult,
    IAutoMovieRecoveryError.ICameraBudget,
    null
  >;
}

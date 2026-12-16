import type {
  AutoMovieRecoveryHumanPhotoField,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { comparePhotoMarks } from "../internal/human-photo/comparePhotoMarks";
import type { IPhotoComparison } from "./IPhotoComparison";
import type { IPhotoMarks } from "./IPhotoMarks";

/**
 * Reproject edited or independently remeasured dimensions into each level,
 * orthographic view. Supply the original measured stature to keep its scale
 * fixed across edits. An explicit reference takes precedence. Otherwise
 * use the supplied stature, then the mean height from referenced views.
 * Without a scale, compare only ratios to the edited stature. Omit missing dimensions,
 * incomplete spans and views without a usable reference. A confirmed
 * envelope limits width only when both edge allowances are known. A
 * contained span does not establish the location of either body edge.
 *
 * Reopen the neutral document and supply the observations again. Its body
 * dimensions alone cannot identify an original reference or clothing limit.
 * Each correction bound holds other views fixed. Different spans can share marks
 * and need not attain their individual bounds simultaneously.
 */
export function compareMarks(
  views: readonly IPhotoMarks[],
  measures: Pick<IAutoMovieHumanBodyAnatomy, AutoMovieRecoveryHumanPhotoField>,
  observedStature?: number,
): IAutoMovieResult<IPhotoComparison[], IAutoMovieRecoveryError.IAdmission, null> {
  return comparePhotoMarks(views, measures, observedStature);
}

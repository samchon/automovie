import type {
  AutoMovieRecoveryHumanPhotoField,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../internal/contracts";

import { comparePhotoMarks } from "../internal/photo-measure/comparePhotoMarks";
import { readPhotoKnown } from "../internal/photo-measure/readPhotoKnown";
import { HUMAN_PHOTO_SUBJECT } from "./HUMAN_PHOTO_SUBJECT";
import type { IPhotoComparison } from "./IPhotoComparison";
import type { IPhotoMarks } from "./IPhotoMarks";

/**
 * Reproject edited or independently remeasured dimensions of a person into each
 * photo. Supply the original measured stature to keep its scale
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
 *
 * A mark that cannot be used is left out and named.
 *
 * `compareSubject` does the same for any other subject.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export function compareMarks(
  views: readonly IPhotoMarks[],
  measures: Pick<IAutoMovieHumanBodyAnatomy, AutoMovieRecoveryHumanPhotoField>,
  observedStature?: number,
): IAutoMovieResult<IPhotoComparison[], IAutoMovieRecoveryError.IAdmission, IPhotoComparison[] | null> {
  return comparePhotoMarks(
    HUMAN_PHOTO_SUBJECT,
    views,
    { measures },
    readPhotoKnown(HUMAN_PHOTO_SUBJECT, observedStature),
    (): string => "$input.observedStature",
  );
}

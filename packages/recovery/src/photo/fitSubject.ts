import type {
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { fitPhotoSubject } from "../internal/photo-subject-fit/fitPhotoSubject";
import type { IPhotoSubjectFit } from "./IPhotoSubjectFit";
import type { IPhotoSubjectModel } from "./IPhotoSubjectModel";
import type { IPhotoSubjectOptions } from "./IPhotoSubjectOptions";
import type { IPhotoSubjectView } from "./IPhotoSubjectView";

/**
 * Find the parameters that make a model look like its photos.
 *
 * Marked points, outlines, measured lengths and priors are weighed by their
 * standard deviations, and all photos are solved together. Cameras can be given
 * or fitted along.
 *
 * Each parameter says where its value comes from. Without any known size, the
 * lengths stay `unresolved` and their ratios are returned.
 *
 * The search follows the slope from the start values. An outline needs a start
 * whose picture overlaps the subject.
 *
 * @todo No model of a human figure ships with this. It waits for the human package to
 *   publish named 3D points of a figure that is built from parameters.
 *
 * @returns The fit, with a finding for every input that was left out of it. Null
 *   without a photo or without a shape at the start.
 */
export function fitSubject(
  model: IPhotoSubjectModel,
  views: readonly IPhotoSubjectView[],
  options: IPhotoSubjectOptions = {},
): IAutoMovieResult<IPhotoSubjectFit, IAutoMovieRecoveryError.IAdmission, IPhotoSubjectFit | null> {
  return fitPhotoSubject(model, views, options);
}

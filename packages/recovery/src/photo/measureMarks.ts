import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieResult,
} from "@automovie/interface";

import { measureRecoveryHumanPhoto } from "../internal/human-photo/measureRecoveryHumanPhoto";
import type { IPhotoMarks } from "./IPhotoMarks";

/**
 * Convert a person's confirmed marks to metric or relative readings. Incomplete
 * reference pairs are named in view order and left out. Incomplete spans, unknown
 * edges and clothing envelopes never supply anatomical widths. `measureSubject`
 * does the same for any other subject.
 */
export function measureMarks(
  views: readonly IPhotoMarks[],
  stature?: number,
): IAutoMovieResult<IAutoMovieRecoveryHumanPhotoMeasurement, IAutoMovieRecoveryError.IAdmission> {
  return measureRecoveryHumanPhoto(views, stature);
}

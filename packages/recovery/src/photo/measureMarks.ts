import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieResult,
} from "@automovie/interface";

import { measurePhotoMarks } from "../internal/human-photo/measurePhotoMarks";
import type { IPhotoMarks } from "./IPhotoMarks";

/**
 * Convert confirmed marks to metric or relative readings. Incomplete reference
 * pairs are refused in view order. Incomplete body spans remain unobserved.
 */
export function measureMarks(
  views: readonly IPhotoMarks[],
  stature?: number,
): IAutoMovieResult<IAutoMovieRecoveryHumanPhotoMeasurement, IAutoMovieRecoveryError.IAdmission, null> {
  return measurePhotoMarks(views, stature);
}

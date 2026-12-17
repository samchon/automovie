import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPhotoMarks } from "../../photo/IPhotoMarks";
import { measureRecoveryHumanPhoto } from "./measureRecoveryHumanPhoto";
import { photoView } from "./photoView";

export function measurePhotoMarks(
  views: readonly IPhotoMarks[],
  stature?: number,
): IAutoMovieResult<IAutoMovieRecoveryHumanPhotoMeasurement, IAutoMovieRecoveryError.IAdmission, null> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  const result = measureRecoveryHumanPhoto({
    views: views.map((view, index) => photoView(view, index, errors)),
    stature,
  });
  if (!errors.length) return result;
  if (!result.success) errors.push(...result.errors);
  return { success: false, errors, value: null };
}

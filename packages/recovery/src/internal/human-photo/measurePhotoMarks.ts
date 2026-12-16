import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPhotoMarks } from "../../photo/IPhotoMarks";
import { measureRecoveryHumanPhoto } from "./measureRecoveryHumanPhoto";
import { photoView } from "./photoView";
import { refuseRecoveryHumanPhoto } from "./refuseRecoveryHumanPhoto";

export function measurePhotoMarks(
  views: readonly IPhotoMarks[],
  stature?: number,
): IAutoMovieResult<IAutoMovieRecoveryHumanPhotoMeasurement, IAutoMovieRecoveryError.IAdmission, null> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  for (const [index, { marks }] of views.entries()) {
    const { length, pixels } = marks;
    if ((length === undefined) !== (pixels === undefined))
      errors.push(refuseRecoveryHumanPhoto(
        `$input.views[${index}].reference`, { length, pixels }, "a complete reference",
        "Enter both millimetres and pixels or omit both.",
      ));
  }
  const result = measureRecoveryHumanPhoto({ views: views.map(photoView), stature });
  if (!errors.length) return result;
  if (!result.success) errors.push(...result.errors);
  return { success: false, errors, value: null };
}

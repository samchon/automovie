import type {
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../internal/contracts";

import { measureRecoveryHumanPhoto } from "../internal/human-photo/measureRecoveryHumanPhoto";
import type { IPhotoMarks } from "./IPhotoMarks";

/**
 * Convert a person's confirmed marks to metric or relative readings. Incomplete
 * reference pairs are named in view order and left out. Incomplete spans, unknown
 * edges and clothing envelopes never supply anatomical widths. `measureSubject`
 * does the same for any other subject.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export function measureMarks(
  views: readonly IPhotoMarks[],
  stature?: number,
): IAutoMovieResult<IAutoMovieRecoveryHumanPhotoMeasurement, IAutoMovieRecoveryError.IAdmission> {
  return measureRecoveryHumanPhoto(views, stature);
}

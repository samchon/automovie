import type { IAutoMovieRecoveryError } from "@automovie/interface";

import type { IRecoveryHumanPhotoPreparedView } from "./IRecoveryHumanPhotoPreparedView";
import type { IRecoveryHumanPhotoValue } from "./IRecoveryHumanPhotoValue";
import { isRecoveryHumanPhotoRepresentable } from "./isRecoveryHumanPhotoRepresentable";
import { meanRecoveryHumanPhotoReadings } from "./meanRecoveryHumanPhotoReadings";
import { refuseRecoveryHumanPhotoOverflow } from "./refuseRecoveryHumanPhotoOverflow";

/** A view scaled by stature cannot contribute to that stature's estimate. */
export function readPhotoStatures(
  photos: readonly IRecoveryHumanPhotoPreparedView[],
  supplied: number | undefined,
  errors: IAutoMovieRecoveryError.IAdmission[],
): { statures: IRecoveryHumanPhotoValue[]; stature: number | null; corrected: boolean } {
  const statures: IRecoveryHumanPhotoValue[] = [];
  for (const [view, photo] of photos.entries()) {
    if (photo.reference === null || photo.span === null) continue;
    const value: number = photo.span.pixels * photo.reference;
    if (isRecoveryHumanPhotoRepresentable(value))
      statures.push({ view, value, source: photo.span.source });
    else errors.push(refuseRecoveryHumanPhotoOverflow(photo.span.path, value));
  }
  return {
    statures,
    stature: supplied ?? (statures.length === 0 ? null : meanRecoveryHumanPhotoReadings(statures)),
    corrected: supplied === undefined && statures.some((reading) => reading.source === "corrected"),
  };
}

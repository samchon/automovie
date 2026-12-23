import type { IAutoMovieRecoveryError } from "@automovie/interface";

import { refuseRecoveryHumanPhoto } from "../human-photo/refuseRecoveryHumanPhoto";

/**
 * Refuses a scale, reading or ratio that overflowed to infinity or underflowed
 * to zero, at the observation that produced it.
 */
export function refusePhotoOverflow(
  path: string,
  value: number,
): IAutoMovieRecoveryError.IAdmission {
  return refuseRecoveryHumanPhoto(
    path,
    value,
    "a scale, reading or ratio that is a finite positive number",
    "Mark the photo, its reference and the known length at comparable magnitudes.",
  );
}

import type { IAutoMovieRecoveryError } from "@automovie/interface";

import { refuseRecoveryHumanPhoto } from "./refuseRecoveryHumanPhoto";

/**
 * A finite pixel coordinate, or `null` after refusing it, so comparisons that
 * need it are skipped.
 */
export function admitRecoveryHumanPhotoCoordinate(
  value: number,
  path: string,
  errors: IAutoMovieRecoveryError.IAdmission[],
): number | null {
  if (Number.isFinite(value)) return value;
  errors.push(
    refuseRecoveryHumanPhoto(
      path,
      value,
      "a finite pixel coordinate",
      "Place the observation on the photo or omit it.",
    ),
  );
  return null;
}

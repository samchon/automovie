import type { IAutoMovieRecoveryError } from "@automovie/interface";

import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";

/** Names a wrong part of a photo's input at its path. */
export function refusePhotoInput(
  path: string,
  value: unknown,
  expected: string,
  fix: string,
): IAutoMovieRecoveryError.IAdmission {
  return recoveryAdmissionFinding(
    path,
    value,
    expected,
    "photo-admission: " + expected,
    fix,
  );
}

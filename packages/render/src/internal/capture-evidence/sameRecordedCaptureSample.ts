import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { sameInspectionShotClock } from "../inspection-identity/sameInspectionShotClock";

/**
 * Match exact recorded clocks without inferring a retimed shot timestamp.
 */
export function sameRecordedCaptureSample(
  left: IAutoMovieInspectionDiagnostics.ITime,
  right: IAutoMovieInspectionDiagnostics.ITime,
): boolean {
  return (
    left.filmTime === right.filmTime && sameInspectionShotClock(left, right)
  );
}

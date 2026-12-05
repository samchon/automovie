import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * Compare source shot paths and the film time of shot-local zero.
 */
export function sameInspectionShotClock(
  left: IAutoMovieInspectionDiagnostics.ITime,
  right: IAutoMovieInspectionDiagnostics.ITime,
): boolean {
  if (left.shot === undefined || right.shot === undefined)
    return left.shot === right.shot;
  if (left.shot.path !== right.shot.path) return false;
  const a: number = left.filmTime - left.shot.time;
  const b: number = right.filmTime - right.shot.time;
  return (
    Math.abs(a - b) <=
    2 *
      Number.EPSILON *
      Math.max(
        Math.abs(left.filmTime),
        Math.abs(right.filmTime),
        Math.abs(left.shot.time),
        Math.abs(right.shot.time),
      )
  );
}

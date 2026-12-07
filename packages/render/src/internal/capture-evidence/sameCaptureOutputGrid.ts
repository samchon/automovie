import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * Test the regular capture clock, where sample i occurs at i divided by fps.
 */
export function sameCaptureOutputGrid(
  left: IAutoMovieInspectionDiagnostics.ITime,
  right: IAutoMovieInspectionDiagnostics.ITime,
): boolean {
  if (left.outputFrame === undefined || right.outputFrame === undefined)
    return false;
  const a: number = left.outputFrame * right.filmTime;
  const b: number = right.outputFrame * left.filmTime;
  // Each product includes one rounded frame instant and one multiplication.
  return (
    Math.abs(a - b) <= 2 * Number.EPSILON * Math.max(Math.abs(a), Math.abs(b))
  );
}

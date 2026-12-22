import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * Describe a sample's clock to the millisecond and, when it has one, its exact
 * output frame. Navigation and logged objects keep the exact seconds.
 */
export function describeInspectorTime(
  time: IAutoMovieInspectionDiagnostics.ITime,
): string {
  const seconds: string = `${Number(time.filmTime.toFixed(3))} s`;
  return time.outputFrame === undefined
    ? seconds
    : `${seconds} (frame ${time.outputFrame})`;
}

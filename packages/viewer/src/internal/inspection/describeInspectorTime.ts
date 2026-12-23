import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { formatInspectorSecond } from "./formatInspectorSecond";

/**
 * Describe a sample's clock and, when it has one, its exact output frame.
 * Navigation and logged objects keep the exact seconds.
 *
 * @param time The sample's time.
 * @param fps The subject's frames per second, or null without a rate.
 */
export function describeInspectorTime(
  time: IAutoMovieInspectionDiagnostics.ITime,
  fps: number | null,
): string {
  const seconds: string = `${formatInspectorSecond(time.filmTime, fps)} s`;
  return time.outputFrame === undefined
    ? seconds
    : `${seconds} (frame ${time.outputFrame})`;
}

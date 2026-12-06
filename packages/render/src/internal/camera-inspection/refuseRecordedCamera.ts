import type { IAutoMovieResultFailure } from "@automovie/interface";

/**
 * The failure a recorded camera text decodes to, naming what is wrong with it.
 */
export function refuseRecordedCamera(problem: string): IAutoMovieResultFailure {
  return { success: false, reason: `The recorded camera ${problem}` };
}

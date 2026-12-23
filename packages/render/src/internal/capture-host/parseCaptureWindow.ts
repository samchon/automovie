import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import { boundedCapturePlanNumber } from "./boundedCapturePlanNumber";
import { wholeCapturePlanNumber } from "./wholeCapturePlanNumber";

/**
 * The window around an event: `0.1s` is a time and `3` a number of frames on
 * each side. Null when the key is absent.
 */
export function parseCaptureWindow(
  text: string | null,
): IAutoMovieCapturePlanRequest["window"] | null {
  const time: string | undefined = text?.trim().match(/^(.*)s$/u)?.[1];
  if (time === undefined) return wholeCapturePlanNumber("window", text, 0);
  return { seconds: boundedCapturePlanNumber("window", time, 0, Infinity)! };
}

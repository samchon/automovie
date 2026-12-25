import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IFinding } from "../findings/IFinding";
import { createFinding } from "../findings/createFinding";

/** Exchange the seconds of an interval that ends before it begins, and tell it. */
export function orderInterval(
  producer: string,
  interval: IAutoMovieMotionInterval,
  told: IFinding[],
): IAutoMovieMotionInterval {
  const { start, end } = interval;
  if (end >= start) return interval;
  told.push(
    createFinding(
      producer,
      "range",
      [start, end],
      "an end at or after the begin",
      `The interval begins at second ${start} and ends at ${end}. Its two seconds are exchanged.`,
      "Exchange its two seconds.",
    ),
  );
  return { start: end, end: start };
}

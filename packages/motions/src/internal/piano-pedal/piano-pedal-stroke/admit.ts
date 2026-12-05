import type { IAutoMovieMotionHumanPianoPedal } from "@automovie/interface";

import { refuse } from "./refuse";

/**
 * Admit the strokes: at least one, each with `0 < from < at <= release < to <
 * duration`, none starting before the previous one ended.
 */
export function admit(
  presses: readonly IAutoMovieMotionHumanPianoPedal.IPress[],
  duration: number,
): void {
  if (presses.length === 0)
    refuse(
      "duration",
      duration,
      "provide a duration and at least one stroke",
    );
  let previous: number = 0;
  for (const { start: from, time: at, release, end: to } of presses) {
    if (
      0 >= from ||
      previous > from ||
      from >= at ||
      at > release ||
      release >= to ||
      to >= duration
    )
      refuse(
        "presses",
        from,
        "use disjoint ordered strokes, with time for approach and recovery",
      );
    previous = to;
  }
}

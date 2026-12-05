import type { IAutoMovieMotionClock } from "@automovie/interface";

import { motionClock } from "../phase-clock/motionClock";

/** Prepare the court stroke's hold and motion instants. */
export function stickBallClock(
  taken: number,
  duration: number,
): IAutoMovieMotionClock {
  return motionClock(taken + duration, [
    { name: "gripped", time: taken },
    { name: "stroke", time: taken + duration * 0.55 },
    { name: "strokeEnd", time: taken + duration * 0.85 },
  ]);
}

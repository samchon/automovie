import { AutoMovieEngineGravity } from "@automovie/engine";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Return the later root of the toss's height at the catching plane.
 *
 * The toss must rise and reach that height before descending.
 */
export function tossFlight(
  partner: string,
  vy: number,
  fall: number,
): number {
  const g: number = AutoMovieEngineGravity.STANDARD;
  if (vy * vy + 2 * g * fall < 0 || vy <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "partner",
      value: partner,
      reason: "the toss never rises to the chest to be caught",
      fix: "toss the object up, above the chest",
    });
  return (vy + Math.sqrt(vy * vy + 2 * g * fall)) / g;
}

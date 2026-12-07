import type { IAutoMovieMotionHumanSustainedForce } from "@automovie/interface";

import { sameSite } from "./same-forces/sameSite";
import { sameVector } from "./same-forces/sameVector";
import { valueAt } from "./same-forces/valueAt";

/**
 * Whether two deliveries match force by force: each force's subject, site and
 * window, and its value at the window's start, middle and end.
 */
export function sameForces(
  a: readonly IAutoMovieMotionHumanSustainedForce[],
  b: readonly IAutoMovieMotionHumanSustainedForce[],
): boolean {
  return (
    a.length === b.length &&
    a.every((x: IAutoMovieMotionHumanSustainedForce, i: number): boolean => {
      const y: IAutoMovieMotionHumanSustainedForce = b[i]!;
      if (
        x.subject !== y.subject ||
        x.start !== y.start ||
        x.end !== y.end ||
        !sameSite(x.at, y.at)
      )
        return false;
      // The last second of the window is read at its own end.
      const middle: number = (x.start + x.end) / 2;
      return [x.start, middle, x.end].every((t: number): boolean =>
        sameVector(valueAt(x, t), valueAt(y, t)),
      );
    })
  );
}

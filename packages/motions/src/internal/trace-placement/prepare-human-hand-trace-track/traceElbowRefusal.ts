import type { AutoMovieHumanLimb } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Report the displayed pose that prevented an explicit elbow admission. */
export function traceElbowRefusal(
  limb: AutoMovieHumanLimb,
  time: number,
  problem: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "elbow",
    value: time,
    reason: `the ${limb} cannot hold its trace at ${time.toFixed(4)} s: ${problem}`,
    fix: "move the course or choose an elbow rule the hand can keep along it",
  });
}

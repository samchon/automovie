import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Refuse a prop's read inside its own read at the same film second: a socket
 * chain that returns to the prop.
 */
export function prepareRefuseHumanMountCycle(
  subject: string,
): (
  t: number,
  path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
) => void {
  return (
    t: number,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
  ): void => {
    if (
      path.some(
        (visit: IAutoMovieMotionHumanPerformanceState.IMountVisit): boolean =>
          visit.subject === subject && visit.seconds === t,
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `props.${subject}.mounted`,
        value: subject,
        reason: `the socket chain returns to ${subject} at ${t} s`,
        fix: "detach one prop from the chain before mounting its carrier",
      });
  };
}

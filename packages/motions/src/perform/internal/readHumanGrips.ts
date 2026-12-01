import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { collectHumanGrips } from "./collectHumanGrips";
import { findHumanProp } from "./findHumanProp";

/*
 * A prop's spans in the order they begin: the prepared ones, or those placed so
 * far while the schedule is resolved.
 */
export function readHumanGrips(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): readonly IAutoMovieMotionHumanPerformanceState.IGrip[] {
  return findHumanProp(self, subject)?.grips ?? collectHumanGrips(self, subject);
}

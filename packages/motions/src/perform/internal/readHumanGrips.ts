import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { collectHumanGrips } from "./collectHumanGrips";

/*
 * A prop's spans in the order they begin: the prepared ones, or those placed so
 * far while the schedule is resolved.
 */
export function readHumanGrips(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): readonly IAutoMovieMotionHumanPerformanceState.IGrip[] {
  return self.grips.get(subject) ?? collectHumanGrips(self, subject);
}

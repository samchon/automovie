import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { HumanFrameBefore } from "./HumanFrameBefore";
import type { HumanPostureAt } from "./HumanPostureAt";
import { prepareReadHumanCarrier } from "./prepareReadHumanCarrier";

/** Select the posture on the action clock without binding a live input. */
export function prepareHumanFramePosture(
  context: IAutoMovieMotionHumanActionContext,
  before: HumanFrameBefore | undefined,
): (t: number, input?: HumanPostureAt) => IAutoMovieMotionHumanPosture {
  if (before === "live")
    return (t: number, input?: HumanPostureAt): IAutoMovieMotionHumanPosture =>
      input!(t);
  return before ?? prepareReadHumanCarrier(context);
}

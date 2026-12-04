import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { HumanFrameBefore } from "../../authoring/internal/HumanFrameBefore";
import type { HumanPostureAt } from "../../authoring/internal/HumanPostureAt";
import { prepareReadHumanCarrier } from "../../authoring/internal/prepareReadHumanCarrier";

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

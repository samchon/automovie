import type {
  IAutoMovieMotionFrameTargetMeeting,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { readMeetingFrame } from "../motion-compiler/coupled/readMeetingFrame";
import type { EntityStage } from "./EntityStage";
import type { HumanFrameAtResult } from "./HumanFrameAtResult";
import { readWorldFrameTarget } from "./readWorldFrameTarget";

/** Read the place a role's contact takes, agreed once by every role. */
export function prepareMeetingFrameTarget(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetMeeting,
): EntityStage {
  let met: ReturnType<typeof readMeetingFrame> | undefined;
  return () =>
    readWorldFrameTarget((): ReturnType<HumanFrameAtResult> => {
      if (met?.success !== true)
        met = readMeetingFrame(context, target, "target");
      return met;
    });
}

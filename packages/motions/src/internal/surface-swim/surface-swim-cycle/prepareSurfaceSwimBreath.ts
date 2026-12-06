import type { IAutoMovieMotionHumanJoints } from "@automovie/interface";

import { prepareHumanHeadShare } from "../../partner-contact/prepareHumanHeadShare";
import { SURFACE_SWIM_CYCLE_PULL } from "../SURFACE_SWIM_CYCLE_PULL";
import { SURFACE_SWIM_CYCLE_TURN } from "../SURFACE_SWIM_CYCLE_TURN";
import { prepareSurfaceSwimPhase } from "./prepareSurfaceSwimPhase";

/** The head's turn for a breath over the recovery. */
export function prepareSurfaceSwimBreath(
  period: number,
): (t: number) => IAutoMovieMotionHumanJoints.Angles {
  const phase: (t: number) => number = prepareSurfaceSwimPhase(period);
  const share: (degrees: number) => IAutoMovieMotionHumanJoints.Angles =
    prepareHumanHeadShare(2);
  const recovery: number = 1 - SURFACE_SWIM_CYCLE_PULL;
  return (t: number): IAutoMovieMotionHumanJoints.Angles => {
    const u: number = phase(t);
    const w: number =
      u < SURFACE_SWIM_CYCLE_PULL
        ? 0
        : Math.sin((Math.PI * (u - SURFACE_SWIM_CYCLE_PULL)) / recovery);
    return share(-SURFACE_SWIM_CYCLE_TURN * w);
  };
}

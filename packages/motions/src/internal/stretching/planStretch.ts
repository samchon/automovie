import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStretch,
  IAutoMovieMotionHumanActionPlan,
  AutoMovieMotionHumanRangeLevel,
  IAutoMovieMotionManner,
  IAutoMovieMotionClock,
} from "@automovie/interface";

import { STRETCH_HOLD } from "./STRETCH_HOLD";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { STRETCH_INTENSITY } from "./STRETCH_INTENSITY";
import { motionManner } from "../phase-clock/motionManner";
import { stretchTimetable } from "./stretchTimetable";
import { planStretchHoldClock } from "./planStretchHoldClock";
import { composeStretch } from "./composeStretch";

/**
 * Plan a stretch.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the hold is negative.
 */
export function planStretch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanStretch.IParams = context.params;
  const hold: number = p.hold ?? STRETCH_HOLD;
  AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
  const level: AutoMovieMotionHumanRangeLevel =
    STRETCH_INTENSITY[p.depth ?? "moderate"];
  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    p.manner,
  );
  const clock: IAutoMovieMotionClock = stretchTimetable(hold, modifiers);
  function build(
    local: IAutoMovieMotionClock,
    prepared: boolean = false,
  ): IAutoMovieMotionHumanActionPlan {
    return composeStretch(context, p, modifiers, level, local, prepared);
  }
  return planStretchHoldClock(context, clock, build);
}


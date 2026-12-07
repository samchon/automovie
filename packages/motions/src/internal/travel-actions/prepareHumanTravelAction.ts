import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../locomotion/AutoMovieMotionHumanLocomotion";
import type { HumanTravelClock } from "./HumanTravelClock";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";
import { prepareHumanTravelClock } from "./prepareHumanTravelClock";

/** Plan the gait within a fixed travel and terminal stance window. */
export function prepareHumanTravelAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.ITravel>,
): IAutoMovieMotionHumanPrepared {
  const phases: HumanTravelClock = prepareHumanTravelClock(
    context,
    context.params,
  );
  const { seconds: _seconds, wait: _wait, hold: _hold, ...request }: AutoMovieMotionHumanLocomotion.ITravel =
    context.params;
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: TRAVEL_STAND_AT_END,
    phases,
    base: AutoMovieMotionHumanStep.locomote(context, {
      ...request,
      phases,
      start: "move",
      end: "hold",
    }),
    parts: [],
  });
}

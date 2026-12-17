import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  AutoMovieMotionHumanLocomotion,
} from "../../templates/locomotion/walking/AutoMovieMotionHumanLocomotion";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";
import { prepareHumanTravelClock } from "./prepareHumanTravelClock";
import { prepareSteppedTravelStance } from "./prepareSteppedTravelStance";

/** Plan the gait within a fixed travel and terminal stance window. */
export function prepareHumanTravelAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.ITravel>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const clock: ReturnType<typeof prepareHumanTravelClock> = prepareHumanTravelClock(
    context,
    context.params,
  );
  if (!clock.success) return clock;
  const { seconds: _seconds, wait: _wait, hold: _hold, ...request }: AutoMovieMotionHumanLocomotion.ITravel =
    context.params;
  return prepareSteppedTravelStance(context, {
    clocks: [clock.value],
    operands: [
      {
        type: "stepLocomote",
        props: { ...request, start: "move", end: "hold" },
        timing: clock,
      },
    ],
    interrupts: TRAVEL_STAND_AT_END,
  });
}

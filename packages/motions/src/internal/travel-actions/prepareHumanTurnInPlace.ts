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

/** Plan the stepping turn and its final planted hold. */
export function prepareHumanTurnInPlace(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.ITurnInPlace>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const clock: ReturnType<typeof prepareHumanTravelClock> = prepareHumanTravelClock(
    context,
    context.params,
  );
  if (!clock.success) return clock;
  return prepareSteppedTravelStance(context, {
    clocks: [clock.value],
    operands: [
      {
        type: "stepLocomote",
        props: {
          start: "move",
          end: "hold",
          mode: "walk",
          facing: context.params.facing,
          turn: "step",
        },
        timing: clock,
      },
    ],
    interrupts: TRAVEL_STAND_AT_END,
  });
}

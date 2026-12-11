import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../locomotion/AutoMovieMotionHumanLocomotion";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";
import { prepareHumanTravelClock } from "./prepareHumanTravelClock";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";

/** Plan the stepping turn and its final planted hold. */
export function prepareHumanTurnInPlace(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.ITurnInPlace>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const clock: ReturnType<typeof prepareHumanTravelClock> = prepareHumanTravelClock(
    context,
    context.params,
  );
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
  const turn: ReturnType<typeof AutoMovieMotionHumanStep.locomote> = AutoMovieMotionHumanStep.locomote(context, {
    phases,
    start: "move",
    end: "hold",
    mode: "walk",
    facing: context.params.facing,
    turn: "step",
  });
  return prepareHumanSupportedAction(context, phases, turn, (base) =>
    AutoMovieMotionHumanAuthoring.prepareResult(context, {
      interrupts: TRAVEL_STAND_AT_END,
      phases,
      base,
      parts: [],
    }));
}

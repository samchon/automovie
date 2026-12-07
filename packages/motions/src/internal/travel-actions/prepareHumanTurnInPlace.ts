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

/** Plan the stepping turn and its final planted hold. */
export function prepareHumanTurnInPlace(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.ITurnInPlace>,
): IAutoMovieMotionHumanPrepared {
  const phases: HumanTravelClock = prepareHumanTravelClock(
    context,
    context.params,
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: TRAVEL_STAND_AT_END,
    phases,
    base: AutoMovieMotionHumanStep.locomote(context, {
      phases,
      start: "move",
      end: "hold",
      mode: "walk",
      facing: context.params.facing,
      turn: "step",
    }),
    parts: [],
  });
}

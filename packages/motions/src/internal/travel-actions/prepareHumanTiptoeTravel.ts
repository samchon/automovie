import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../locomotion/AutoMovieMotionHumanLocomotion";
import { HUMAN_GAIT_SNEAK } from "../locomotion/HUMAN_GAIT_SNEAK";
import type { HumanTravelClock } from "./HumanTravelClock";
import { TIPTOE_HEELS } from "./TIPTOE_HEELS";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";
import { prepareHumanTravelClock } from "./prepareHumanTravelClock";

/** Plan a walk on the balls of the feet along the route and recover the final stance. */
export function prepareHumanTiptoeTravel(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.ITiptoe>,
): IAutoMovieMotionHumanPrepared {
  const {
    seconds: _seconds,
    wait: _wait,
    hold: _hold,
    pace,
    ...route
  }: AutoMovieMotionHumanLocomotion.ITiptoe = context.params;
  const phases: HumanTravelClock = prepareHumanTravelClock(
    context,
    context.params,
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: TRAVEL_STAND_AT_END,
    decisive: "arrive",
    phases,
    base: AutoMovieMotionHumanBase.travel(context, {
      ...route,
      pace: pace ?? "slow",
      gait: { heels: TIPTOE_HEELS, arms: HUMAN_GAIT_SNEAK.arms },
      phases,
      start: "move",
      end: "hold",
    }),
    parts: [],
  });
}

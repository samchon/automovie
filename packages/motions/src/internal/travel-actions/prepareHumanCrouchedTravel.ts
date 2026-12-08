import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../locomotion/AutoMovieMotionHumanLocomotion";
import type { HumanTravelClock } from "./HumanTravelClock";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";
import { prepareHumanTravelClock } from "./prepareHumanTravelClock";

/** Plan low walking on the prescribed route and recover the final stance. */
export function prepareHumanCrouchedTravel(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.ICrouchWalk>,
): IAutoMovieMotionHumanPrepared {
  const {
    seconds: _seconds,
    wait: _wait,
    hold: _hold,
    pelvis,
    pace,
    ...route
  }: AutoMovieMotionHumanLocomotion.ICrouchWalk = context.params;
  AutoMovieMotionHumanRefusal.Bound.within(
    "pelvis",
    pelvis,
    -Infinity,
    0,
    "hip heights",
    "maximum",
  );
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
      gait: { bob: { mean: pelvis, amplitude: 0 } },
      phases,
      start: "move",
      end: "hold",
    }),
    parts: [],
  });
}

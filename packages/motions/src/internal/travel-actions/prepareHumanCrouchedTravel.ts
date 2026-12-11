import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../locomotion/AutoMovieMotionHumanLocomotion";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";
import { prepareHumanTravelClock } from "./prepareHumanTravelClock";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";

/** Plan low walking on the prescribed route and recover the final stance. */
export function prepareHumanCrouchedTravel(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.ICrouchWalk>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const {
    seconds: _seconds,
    wait: _wait,
    hold: _hold,
    pelvis,
    pace,
    ...route
  }: AutoMovieMotionHumanLocomotion.ICrouchWalk = context.params;
  const lowered = admitHumanNumericRange("pelvis", pelvis, {
    kind: "range", minimum: null, maximum: 0, open: "maximum", unit: "hip heights",
  });
  if (!lowered.success) return lowered;
  const clock = prepareHumanTravelClock(
    context,
    context.params,
  );
  if (!clock.success) return clock;
  const phases = clock.value;
  const travel = AutoMovieMotionHumanBase.travel(context, {
    ...route,
    pace: pace ?? "slow",
    gait: { bob: { mean: pelvis, amplitude: 0 } },
    phases,
    start: "move",
    end: "hold",
  });
  return prepareHumanSupportedAction(context, phases, travel, (base) =>
    AutoMovieMotionHumanAuthoring.prepareResult(context, {
      interrupts: TRAVEL_STAND_AT_END,
      decisive: "arrive",
      phases,
      base,
      parts: [],
    }));
}

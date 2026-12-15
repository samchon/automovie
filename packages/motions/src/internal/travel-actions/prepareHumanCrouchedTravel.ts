import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../templates/locomotion/walking/AutoMovieMotionHumanLocomotion";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";
import { prepareHumanTravelClock } from "./prepareHumanTravelClock";
import { retainHumanTravelClock } from "./retainHumanTravelClock";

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
  const lowered: IAutoMovieResult<number, IAutoMovieMotionError, null> = admitHumanNumericRange(
    "pelvis",
    pelvis,
    {
      kind: "range",
      minimum: null,
      maximum: 0,
      open: "maximum",
      unit: "hip heights",
    },
  );
  if (!lowered.success) return lowered;
  const clock: ReturnType<typeof prepareHumanTravelClock> = prepareHumanTravelClock(
    context,
    context.params,
  );
  if (!clock.success) return withContactWarnings(clock, lowered);
  const phases: typeof clock.value = clock.value;
  const travel: ReturnType<typeof AutoMovieMotionHumanBase.travel> = AutoMovieMotionHumanBase.travel(
    context,
    {
      ...route,
      pace: pace ?? "slow",
      gait: { bob: { mean: pelvis, amplitude: 0 } },
      phases,
      start: "move",
      end: "hold",
    },
  );
  return prepareHumanSupportedAction(
    context,
    phases,
    withContactWarnings(
      retainHumanTravelClock(travel, phases.end),
      lowered,
      clock,
    ),
    (base: IAutoMovieMotionHumanPreparedPart): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> =>
      AutoMovieMotionHumanAuthoring.prepareResult(context, {
        interrupts: TRAVEL_STAND_AT_END,
        decisive: "arrive",
        phases,
        base,
        parts: [],
      }),
  );
}

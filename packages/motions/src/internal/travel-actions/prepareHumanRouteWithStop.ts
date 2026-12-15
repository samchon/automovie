import type {
  IAutoMovieErrorRange,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../templates/locomotion/walking/AutoMovieMotionHumanLocomotion";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";
import { retainHumanTravelClock } from "./retainHumanTravelClock";

/** Plan both route legs and hold the intermediate stance until departure. */
export function prepareHumanRouteWithStop(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.IRouteWithStop>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { stop, firstSeconds, secondSeconds, ...route }: AutoMovieMotionHumanLocomotion.IRouteWithStop =
    context.params;
  const range: IAutoMovieErrorRange = {
    kind: "range",
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "s",
  } as const;
  const first: IAutoMovieResult<number, IAutoMovieMotionError, null> = admitHumanNumericRange(
    "firstSeconds",
    firstSeconds,
    range,
  );
  const second: IAutoMovieResult<number, IAutoMovieMotionError, null> = admitHumanNumericRange(
    "secondSeconds",
    secondSeconds,
    range,
  );
  if (!first.success || !second.success)
    return {
      success: false,
      value: null,
      errors: [...(first.success ? [] : first.errors), ...(second.success ? [] : second.errors)],
    };
  const clock: IAutoMovieResult<IAutoMovieMotionHumanPhases<
    "start" | "first" | "resume" | "end"
  >, IAutoMovieMotionError, null> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "first", length: firstSeconds, fixed: true, event: false },
        { name: "resume", length: secondSeconds, fixed: true },
      ],
    });
  if (!clock.success) return withContactWarnings(clock, first, second);
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "first" | "resume" | "end"
  > = clock.value;
  const travel: ReturnType<typeof AutoMovieMotionHumanBase.travel> = AutoMovieMotionHumanBase.travel(
    context,
    {
      ...route,
      phases,
      start: "start",
      end: "end",
      pass: { target: stop, time: "resume" },
    },
  );
  return prepareHumanSupportedAction(
    context,
    phases,
    withContactWarnings(
      retainHumanTravelClock(travel, phases.end),
      first,
      second,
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

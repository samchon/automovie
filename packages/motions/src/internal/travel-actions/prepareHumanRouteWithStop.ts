import type {
  IAutoMovieErrorRange,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../templates/locomotion/walking/AutoMovieMotionHumanLocomotion";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";
import { prepareRetainedTravelStance } from "./prepareRetainedTravelStance";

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
  return prepareRetainedTravelStance(context, {
    clocks: [clock.value],
    operands: [
      {
        type: "travel",
        props: {
          ...route,
          start: "start",
          end: "end",
          pass: { target: stop, time: "resume" },
        },
        retain: "trackEnd",
        prior: [first, second, clock],
      },
    ],
    decisive: "arrive",
    interrupts: TRAVEL_STAND_AT_END,
  });
}

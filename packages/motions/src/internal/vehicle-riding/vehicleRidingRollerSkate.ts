import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanVehicleRiding } from "../../templates/carrier/AutoMovieMotionHumanVehicleRiding";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { prepareHumanBaseOnly } from "../part-composition/prepareHumanBaseOnly";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanBaseSummary } from "../part-composition/prepareHumanBaseSummary";

/**
 * Push left, push right, then coast or brake on two worn roller skates.
 */
export function vehicleRidingRollerSkate(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IRollerSkate>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { leftPush, rightPush, coast, crouch, ...route }: AutoMovieMotionHumanVehicleRiding.IRollerSkate = context.params;
  for (const [axis, time] of Object.entries({ leftPush, rightPush, coast })) {
    const duration: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      axis,
      time,
      {
        kind: "range",
        minimum: 0,
        maximum: Number.MAX_VALUE,
        open: "minimum",
        unit: "s",
      },
    );
    if (!duration.success) return duration;
  }
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"leftPush" | "rightPush" | "coast">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        {
          name: "leftPush",
          length: leftPush,
          fixed: true,
        },
        {
          name: "rightPush",
          length: rightPush,
          fixed: true,
        },
        {
          name: "coast",
          length: coast,
          fixed: true,
        },
      ],
    },
  );
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
  const glide: ReturnType<typeof AutoMovieMotionHumanBase.glide> = AutoMovieMotionHumanBase.glide(
    context,
    {
      phases,
      on: {
        type: "runner",
        ...route,
        start: "start",
        end: "end",
        strokes: [
          { side: "left", start: "leftPush", end: "rightPush" },
          { side: "right", start: "rightPush", end: "coast" },
        ],
      },
      ...(crouch === undefined ? {} : { crouch }),
    },
  );
  const base: typeof glide = withContactWarnings(glide, clock);
  // The refused glide's own span has no clock form; keep its event-free prefix.
  if (!glide.success && glide.value !== null)
    return prepareHumanBaseSummary(context, {
      summaries: [{ end: glide.value.end, events: () => [] }],
      parts: [base],
    });
  return prepareHumanBaseOnly(context, {
    clocks: [phases],
    parts: [base],
    ...(glide.success ? { decisive: "leftPush" } : {}),
  });
}

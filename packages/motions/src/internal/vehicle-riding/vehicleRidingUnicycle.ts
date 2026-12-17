import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartFootPlant,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanVehicleRiding } from "../../templates/carrier/AutoMovieMotionHumanVehicleRiding";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { compileVehicleUnicycle } from "./compileVehicleUnicycle";
import { plants } from "./plants";

/**
 * Carry a seated unicyclist on its saddle, with both balls of the feet on
 * the live pedals. The cycle and its balance come from the authored carrier.
 */
export function vehicleRidingUnicycle(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IUnicycle>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { duration, pedals, ...seat }: AutoMovieMotionHumanVehicleRiding.IUnicycle = context.params;
  const seated: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["seated"],
  );
  if (!seated.success) return seated;
  const timed: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "duration",
    duration,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
      open: "minimum",
    },
  );
  if (!timed.success) return timed;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"pedal">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        {
          name: "pedal",
          length: timed.value,
          fixed: true,
        },
      ],
    },
  );
  if (!clock.success) return clock;
  return compileVehicleUnicycle(context, {
    clocks: [clock.value],
    operands: [{ type: "ride", props: { ...seat, posture: "seat" } }],
    // Only an admitted saddle reads its pedal row.
    get groups(): readonly (readonly IAutoMovieMotionHumanPartFootPlant<"start" | "pedal" | "end">[])[] {
      return [plants(pedals, "ball")];
    },
  });
}

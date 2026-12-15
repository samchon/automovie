import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { RIFLE_DRILL_POSES } from "./RIFLE_DRILL_POSES";
import { prepareRifleWield } from "./prepareRifleWield";

/**
 * Seat the percussion rifle's butt in the shooting shoulder pocket and lay the
 * barrel onto the line of aim (Hardee 1855, "Aim"; US Army FM 3-22.9: 0.60 s
 * shoulder presentation scaled by performer skill, then held for `hold`).
 */
export function prepareHumanRiflePresent(
  context: IAutoMovieMotionHumanActionContext<{
    rifle: string;
    hand?: AutoMovieHumanSide;
    target?: IAutoMovieMotionTarget;
    hold?: number;
  }>,
): ReturnType<typeof prepareRifleWield> {
  const hold: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange("hold", context.params.hold ?? 1, {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
    });
  if (!hold.success) return humanValidationFailure(context, hold.errors);
  const clock: ReturnType<
    typeof AutoMovieMotionHumanPhases.sequenceResult<"aim" | "presented">
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      { name: "aim", length: 0.6, event: false },
      { name: "presented", length: hold.value, fixed: true },
    ],
  });
  if (!clock.success) return clock;
  return prepareRifleWield(
    context,
    clock.value,
    "presented",
    [{ time: "presented", pose: RIFLE_DRILL_POSES.aim }],
    clock.warnings,
  );
}

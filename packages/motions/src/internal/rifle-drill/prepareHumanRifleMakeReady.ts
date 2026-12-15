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
 * Bring a two-handed percussion rifle to the diagonal ready carriage across
 * the chest (Hardee 1855, School of the Soldier, "Ready": ~0.65 s transition
 * at 120 BPM quick time, scaled by performer skill; held for `hold` seconds).
 */
export function prepareHumanRifleMakeReady(
  context: IAutoMovieMotionHumanActionContext<{
    rifle: string;
    hand?: AutoMovieHumanSide;
    target?: IAutoMovieMotionTarget;
    hold?: number;
  }>,
): ReturnType<typeof prepareRifleWield> {
  const hold: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange("hold", context.params.hold ?? 0.5, {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
    });
  if (!hold.success) return humanValidationFailure(context, hold.errors);
  const clock: ReturnType<
    typeof AutoMovieMotionHumanPhases.sequenceResult<"raise" | "ready">
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      { name: "raise", length: 0.65, event: false },
      { name: "ready", length: hold.value, fixed: true },
    ],
  });
  if (!clock.success) return clock;
  return prepareRifleWield(
    context,
    clock.value,
    "ready",
    [{ time: "ready", pose: RIFLE_DRILL_POSES.ready }],
    clock.warnings,
  );
}

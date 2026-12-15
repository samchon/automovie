import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { RIFLE_DRILL_POSES } from "./RIFLE_DRILL_POSES";
import { prepareRifleWield } from "./prepareRifleWield";

/**
 * Fire or misfire one shot from a shouldered two-handed percussion rifle.
 *
 * Resolves the outcome before geometry (`law-design.md#outcome-as-input`):
 * - `"fire"`: emits `break` (decisive, 0.12 s press scaled by skill) and
 *   `risen` (+0.08 s recoil peak), recovering onto the line of aim (+0.28 s).
 * - `"misfire"`: emits `misfire` (decisive, 0.12 s press scaled by skill) with
 *   no recoil kick and no `break`/`risen` events, holding steady on target.
 * - `"seeded"`: draws deterministically via `AutoMovieMotionHumanVariation.choice`
 *   using `misfireRate` (default 0.05).
 */
export function prepareHumanRifleFire(
  context: IAutoMovieMotionHumanActionContext<{
    rifle: string;
    hand?: AutoMovieHumanSide;
    target?: IAutoMovieMotionTarget;
    outcome?: "fire" | "misfire" | "seeded";
    misfireRate?: number;
    hold?: number;
  }>,
): ReturnType<typeof prepareRifleWield> {
  const hold: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange("hold", context.params.hold ?? 0, {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
    });
  if (!hold.success) return humanValidationFailure(context, hold.errors);

  const rate: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange(
      "misfireRate",
      context.params.misfireRate ?? DEFAULT_MISFIRE_RATE,
      { kind: "range", minimum: 0, maximum: 1, unit: "probability" },
    );
  if (!rate.success) return humanValidationFailure(context, rate.errors);

  const requested: "fire" | "misfire" | "seeded" =
    context.params.outcome ?? "fire";
  let misfired: boolean = requested === "misfire";
  if (requested === "seeded") {
    if (rate.value <= 0) misfired = false;
    else if (rate.value >= 1) misfired = true;
    else {
      const drawn: ReturnType<typeof AutoMovieMotionHumanVariation.choice> =
        AutoMovieMotionHumanVariation.choice(context, {
          key: "rifle.misfire",
          options: [
            { value: 0, weight: 1 - rate.value },
            { value: 1, weight: rate.value },
          ],
          source: {
            type: "cited",
            citation:
              "US Ordnance percussion cap reliability trials (~5% misfire rate; Bilby 1996, Civil War Firearms)",
          },
        });
      if (!drawn.success) return drawn;
      misfired = drawn.value.value === 1;
    }
  }

  if (misfired) {
    const clock: ReturnType<
      typeof AutoMovieMotionHumanPhases.sequenceResult<"press" | "misfire">
    > = AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "press", length: 0.12, event: false },
        { name: "misfire", length: 0.36 + hold.value, fixed: true },
      ],
    });
    if (!clock.success) return clock;
    return prepareRifleWield(
      context,
      clock.value,
      "misfire",
      [
        { time: "misfire", pose: RIFLE_DRILL_POSES.misfire },
        { time: "end", pose: RIFLE_DRILL_POSES.aim },
      ],
      clock.warnings,
    );
  }

  const clock: ReturnType<
    typeof AutoMovieMotionHumanPhases.sequenceResult<
      "press" | "break" | "risen" | "recovered"
    >
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      { name: "press", length: 0.12, event: false },
      { name: "break", length: 0.08, fixed: true },
      { name: "risen", length: 0.28, fixed: true },
      ...(hold.value > 0
        ? [{ name: "recovered" as const, length: hold.value, fixed: true }]
        : []),
    ],
  });
  if (!clock.success) return withContactWarnings(clock);
  return prepareRifleWield(
    context,
    clock.value,
    "break",
    [
      { time: "break", pose: RIFLE_DRILL_POSES.aim },
      { time: "risen", pose: RIFLE_DRILL_POSES.recoil },
      {
        time: hold.value > 0 ? "recovered" : "end",
        pose: RIFLE_DRILL_POSES.aim,
      },
    ],
    clock.warnings,
  );
}

/** Historical percussion-cap misfire probability (~5%, US Ordnance Trials / Bilby 1996). */
const DEFAULT_MISFIRE_RATE: number = 0.05;

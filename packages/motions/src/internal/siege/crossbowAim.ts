import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanCrossbow } from "../../templates/siege/AutoMovieMotionHumanCrossbow";
import { baseStand } from "../base/baseStand";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { CROSSBOW_POSES } from "./CROSSBOW_POSES";
import { crossbowEyeFrame } from "./crossbowEyeFrame";

/**
 * Bring a held crossbow to the shooting shoulder and hold the `butt` to `rail`
 * line on target (or at a lowered ready carriage).
 */
export function crossbowAim(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCrossbow.IAim>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const hold: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "hold",
    context.params.hold ?? AIM_DEFAULT_HOLD_SECONDS,
    { kind: "range", minimum: 0, maximum: null, unit: "s" },
  );
  if (!hold.success) return humanValidationFailure(context, hold.errors);

  const clock: ReturnType<
    typeof AutoMovieMotionHumanPhases.sequenceResult<"raise" | "aimed">
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      { name: "raise", length: AIM_RAISE_SECONDS, event: false },
      { name: "aimed", length: hold.value, fixed: true },
    ],
  });
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;

  const stood: ReturnType<typeof baseStand> = baseStand(context, { phases });
  const base: ReturnType<typeof baseStand> =
    clock.warnings === undefined
      ? stood
      : { ...stood, warnings: [...clock.warnings, ...(stood.warnings ?? [])] };
  if (!base.success) return base;

  const hand: AutoMovieHumanSide = context.params.hand ?? "right";
  const supportSide: AutoMovieHumanSide = hand === "right" ? "left" : "right";
  const aimed: ReturnType<typeof crossbowEyeFrame> = crossbowEyeFrame(
    context,
    hand,
    context.params.target,
  );
  if (!aimed.success) return withContactWarnings(aimed, base);

  const frame: IAutoMovieMotionFrameTarget = aimed.value;
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: context.params.crossbow,
    site: "grip",
    axis: { from: "butt", to: "rail" },
  };
  const carriage: AutoMovieMotionHumanCrossbow.Carriage =
    context.params.carriage ?? "aim";

  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base:
      aimed.warnings === undefined
        ? base
        : { ...base, warnings: [...(base.warnings ?? []), ...aimed.warnings] },
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side: hand,
        stages: [
          {
            type: "goal",
            goal: {
              effector,
              target: {
                type: "offset",
                of: frame,
                transform: CROSSBOW_POSES[carriage],
              },
              align: "frame",
              track: "frozen",
            },
            start: "aimed",
          } satisfies IAutoMovieMotionHumanReach.IStage<"raise" | "aimed" | "start" | "end">,
        ],
      }),
      AutoMovieMotionHumanCustody.prepareCarry(context, {
        phases,
        prop: context.params.crossbow,
        sides: [hand],
        start: "start",
        end: "end",
      }),
    ],
    decisive: "aimed",
    yields: ["head", `${supportSide}Arm`, `${supportSide}Hand`],
  });
}
const AIM_RAISE_SECONDS: number = 0.7;

const AIM_DEFAULT_HOLD_SECONDS: number = 1.0;

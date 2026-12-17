import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanCrossbow } from "../../templates/siege/AutoMovieMotionHumanCrossbow";
import { baseStand } from "../base/baseStand";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";

const CRANEQUIN_APPROACH_SECONDS: number = 0.5;
const CRANEQUIN_SECONDS_PER_TURN: number = 0.7;
const CRANEQUIN_RECOVER_SECONDS: number = 0.4;
/** Payne-Gallwey (The Crossbow, 1903, p. 134): 30 full crank turns wind the full draw. */
const CRANEQUIN_MAX_ANGLE_DEGREES: number = 30 * 360;

/**
 * Span a crossbow by turning its cranequin `crank` handle to wind the coupled
 * `string` slider, optionally steadying `foreEnd` with the opposite hand.
 */
export function crossbowSpanCranequin(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCrossbow.ISpanCranequin>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const angle: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "angle",
    context.params.angle ?? 360,
    {
      kind: "range",
      minimum: 0,
      maximum: CRANEQUIN_MAX_ANGLE_DEGREES,
      unit: "deg",
      open: "minimum",
    },
  );
  if (!angle.success) return humanValidationFailure(context, angle.errors);

  const defaultWind: number = Math.max(
    0.4,
    (angle.value / 360) * CRANEQUIN_SECONDS_PER_TURN,
  );
  const windSeconds: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "wind",
    context.params.wind ?? defaultWind,
    { kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum" },
  );
  if (!windSeconds.success)
    return humanValidationFailure(context, windSeconds.errors);

  const clock: ReturnType<
    typeof AutoMovieMotionHumanPhases.sequenceResult<"approach" | "wind" | "spanned">
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      { name: "approach", length: CRANEQUIN_APPROACH_SECONDS, event: false },
      { name: "wind", length: windSeconds.value },
      { name: "spanned", length: CRANEQUIN_RECOVER_SECONDS },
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
  const supportHand: AutoMovieHumanSide = hand === "right" ? "left" : "right";
  const steady: boolean = context.params.steady ?? false;

  const parts: IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    null
  >[] = [
    AutoMovieMotionHumanGrip.drive(context, {
      phases,
      target: { type: "site", entity: context.params.crossbow, site: "crank" },
      effector: { type: "hand", side: hand, surface: "grip" },
      mechanism: { type: "turn", angle: angle.value },
      start: "start",
      time: "wind",
      holdEnd: "spanned",
      end: "end",
    }),
  ];

  const held = AutoMovieMotionHumanCustody.held(context, {
    prop: context.params.crossbow,
    time: 0,
  });
  if (held.success && held.value !== null && held.value.side === supportHand) {
    parts.push(
      AutoMovieMotionHumanCustody.prepareCarry(context, {
        phases,
        prop: context.params.crossbow,
        sides: [supportHand],
        start: "start",
        end: "end",
      }),
    );
  } else if (steady) {
    parts.push(
      AutoMovieMotionHumanGrip.on(context, {
        phases,
        side: supportHand,
        target: {
          type: "site",
          entity: context.params.crossbow,
          site: "foreEnd",
        },
        start: "start",
        time: "wind",
        release: "spanned",
        back: "end",
        take: false,
      }),
    );
  }

  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base,
    parts,
    decisive: "spanned",
    yields:
      steady || (held.success && held.value !== null && held.value.side === supportHand)
        ? ["head"]
        : ["head", `${supportHand}Arm`, `${supportHand}Hand`],
  });
}

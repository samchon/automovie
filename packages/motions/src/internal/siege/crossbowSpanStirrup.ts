import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import type { AutoMovieMotionHumanCrossbow } from "../../siege/AutoMovieMotionHumanCrossbow";
import { baseStand } from "../base/baseStand";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";

const STIRRUP_APPROACH_SECONDS: number = 0.5;
const STIRRUP_DRAW_SECONDS: number = 0.9;
const STIRRUP_RECOVER_SECONDS: number = 0.5;
const STIRRUP_DEFAULT_LEAN_DEGREES: number = 18;
/** Payne-Gallwey (The Crossbow, 1903, p. 134): 5.5 in string draw travel. */
const CROSSBOW_STRING_TRAVEL_METRES: number = 5.5 * 0.0254;

/**
 * Span a crossbow by bracing a foot in its `stirrup` and drawing the `string`
 * slider back to the nut catch while leaning over the stock.
 */
export function crossbowSpanStirrup(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCrossbow.ISpanStirrup>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const travel: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "travel",
    context.params.travel ?? CROSSBOW_STRING_TRAVEL_METRES,
    { kind: "range", minimum: 0, maximum: null, unit: "m", open: "minimum" },
  );
  if (!travel.success) return humanValidationFailure(context, travel.errors);

  const lean: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "lean",
    context.params.lean ?? STIRRUP_DEFAULT_LEAN_DEGREES,
    { kind: "range", minimum: 0, maximum: 45, unit: "deg" },
  );
  if (!lean.success) return humanValidationFailure(context, lean.errors);

  const drawSeconds: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "draw",
    context.params.draw ?? STIRRUP_DRAW_SECONDS,
    { kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum" },
  );
  if (!drawSeconds.success) return humanValidationFailure(context, drawSeconds.errors);

  const clock: ReturnType<
    typeof AutoMovieMotionHumanPhases.sequenceResult<"approach" | "draw" | "spanned">
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      { name: "approach", length: STIRRUP_APPROACH_SECONDS, event: false },
      { name: "draw", length: drawSeconds.value },
      { name: "spanned", length: STIRRUP_RECOVER_SECONDS },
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
  const foot: AutoMovieHumanSide = context.params.foot ?? (hand === "right" ? "left" : "right");
  const freeSide: AutoMovieHumanSide = hand === "right" ? "left" : "right";

  const parts: IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    null
  >[] = [
    AutoMovieMotionHumanFoot.plant(context, {
      phases,
      side: foot,
      target: { type: "site", entity: context.params.crossbow, site: "stirrup" },
      start: "draw",
      end: "spanned",
    }),
    AutoMovieMotionHumanGrip.drive(context, {
      phases,
      target: { type: "site", entity: context.params.crossbow, site: "string" },
      effector: { type: "hand", side: hand, surface: "grip" },
      mechanism: { type: "slide", travel: travel.value },
      start: "start",
      time: "draw",
      holdEnd: "spanned",
      end: "end",
    }),
  ];
  if (lean.value > 0) {
    parts.push(
      AutoMovieMotionHumanTrunk.lean(context, {
        phases,
        start: "start",
        end: "end",
        toward: { type: "heading", azimuth: 0 },
        angle: lean.value,
      }),
    );
  }

  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base,
    parts,
    decisive: "spanned",
    yields: ["head", `${freeSide}Arm`, `${freeSide}Hand`],
  });
}

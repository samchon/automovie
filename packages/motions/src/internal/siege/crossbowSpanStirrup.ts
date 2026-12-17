import { AutoMovieCoreAffordanceArticulation } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanCrossbow } from "../../templates/siege/AutoMovieMotionHumanCrossbow";
import { baseStand } from "../base/baseStand";
import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { prepareHumanStopScalarCurve } from "../prepared-tracks/prepareHumanStopScalarCurve";

const STIRRUP_APPROACH_SECONDS: number = 0.5;
const STIRRUP_DRAW_SECONDS: number = 0.9;
const STIRRUP_RECOVER_SECONDS: number = 0.5;
const STIRRUP_DEFAULT_LEAN_DEGREES: number = 18;
/** Payne-Gallwey (The Crossbow, 1903, p. 134): 5.5 in string draw travel. */
const CROSSBOW_STRING_TRAVEL_METRES: number = 5.5 * 0.0254;
/**
 * Span a crossbow by bracing a foot in its `stirrup` and drawing the `string`
 * slider back to the nut catch while leaning over the stock. Where `string`
 * follows a non-reversible ratio leader (the crossbow's `crank`), the hand
 * tracks the live `string` site while the prop drive addresses the controlling
 * leader articulation at the inverse ratio.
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
  if (!drawSeconds.success)
    return humanValidationFailure(context, drawSeconds.errors);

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
  const foot: AutoMovieHumanSide = context.params.foot ??
    (hand === "right" ? "left" : "right");
  const freeSide: AutoMovieHumanSide = hand === "right" ? "left" : "right";

  const stringDrive: ReturnType<typeof AutoMovieMotionHumanGrip.drive> =
    AutoMovieMotionHumanGrip.drive(context, {
      phases,
      target: { type: "site", entity: context.params.crossbow, site: "string" },
      effector: { type: "hand", side: hand, surface: "grip" },
      mechanism: { type: "slide", travel: travel.value },
      start: "start",
      time: "draw",
      holdEnd: "spanned",
      end: "end",
    });

  const resolvedDrive: ReturnType<typeof AutoMovieMotionHumanGrip.drive> =
    stringDrive.success
      ? {
          ...stringDrive,
          value: resolveLeaderDrive(
            context,
            stringDrive.value,
            context.params.crossbow,
            phases.time("draw"),
            phases.time("spanned"),
            travel.value,
          ),
        }
      : stringDrive;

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
    resolvedDrive,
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

const TRAVEL_ROUNDING_TOLERANCE: number = 1e-6;

/**
 * When the crossbow's `string` slider is a non-reversible ratio follower of an
 * upstream leader (e.g. `crank`), remap the emitted prop drive onto that
 * leader so the performance accepts the drive while moving `string` through
 * the exact requested draw travel.
 */
function resolveLeaderDrive(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCrossbow.ISpanStirrup>,
  part: IAutoMovieMotionHumanPreparedPart,
  propSubject: string,
  drawTime: number,
  spannedTime: number,
  stringTravel: number,
): IAutoMovieMotionHumanPreparedPart {
  if (part.drives.length === 0) return part;
  const binding: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    context,
    propSubject,
  );
  if (!binding.success) return part;
  const affordances: readonly IAutoMovieAffordance[] =
    binding.value.prop.affordances ?? [];
  const byId = (id: string): IAutoMovieAffordance | undefined =>
    affordances.find((a: IAutoMovieAffordance): boolean => a.id === id);
  let current: IAutoMovieAffordance | undefined = byId("string");
  let ratio: number = 1;
  const visited: Set<string> = new Set();
  while (
    current !== undefined &&
    !visited.has(current.id) &&
    current.follows?.type === "ratio" &&
    current.follows.reversible !== true &&
    current.follows.ratio !== 0
  ) {
    visited.add(current.id);
    ratio *= current.follows.ratio;
    current = byId(current.follows.id);
  }
  if (current === undefined || current.id === "string") return part;
  const leader: IAutoMovieAffordance = current;
  const state: Readonly<Record<string, number>> =
    binding.value.state?.(context.offset) ?? {};
  const leaderBase: number =
    AutoMovieCoreAffordanceArticulation.travel(affordances, state, leader.id) ??
    0;
  let leaderEnd: number = leaderBase + stringTravel / ratio;
  if (
    leader.travel !== undefined &&
    leaderEnd > leader.travel &&
    leaderEnd - leader.travel <= TRAVEL_ROUNDING_TOLERANCE
  )
    leaderEnd = leader.travel;
  if (leaderEnd < 0 && leaderEnd >= -TRAVEL_ROUNDING_TOLERANCE) leaderEnd = 0;
  const drives: IAutoMovieMotionHumanPreparedDrive[] = part.drives.map(
    (
      drive: IAutoMovieMotionHumanPreparedDrive,
    ): IAutoMovieMotionHumanPreparedDrive =>
      drive.prop === propSubject && drive.articulation === "string"
        ? {
            ...drive,
            articulation: leader.id,
            travel: prepareHumanStopScalarCurve(
              { type: "stop", time: drawTime, value: leaderBase },
              { type: "stop", time: spannedTime, value: leaderEnd },
            ),
          }
        : drive,
  );
  return { ...part, drives };
}

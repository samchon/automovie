import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieIntentTiming,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanFoot,
} from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import {
  AutoMovieMotionHumanStep,
} from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import {
  AutoMovieMotionHumanGuard,
} from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import {
  AutoMovieMotionHumanWeapon,
} from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import {
  AutoMovieMotionHumanBase,
} from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import {
  AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import {
  AutoMovieMotionHumanFrame,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import {
  AutoMovieMotionHumanPose,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import {
  AutoMovieMotionHumanTrunk,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import {
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanVariation,
} from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import {
  HUMAN_PLACEMENT_BASIS,
  type IHumanPlacementBasisContext,
} from "../frame-composition/humanPlacementBasis";
import type { IHumanMotionAbortFinding } from "../human-refusal-diagnostics/IHumanMotionAbortFinding";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/isHumanMotionAbort";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanReachMeasuredTarget } from "../reach-placement/prepareHumanReachMeasuredTarget";
import { STRIKING_DISCIPLINE } from "./STRIKING_DISCIPLINE";
import { STRIKING_RANGES } from "./STRIKING_RANGES";
import { STRIKING_STANCE } from "./STRIKING_STANCE";
import { PUNCH_GUARD_DROP } from "./prepare-human-strike-punch/PUNCH_GUARD_DROP";
import { PUNCH_HOOK_FLEXION } from "./prepare-human-strike-punch/PUNCH_HOOK_FLEXION";
import { PUNCH_TURN } from "./prepare-human-strike-punch/PUNCH_TURN";
import { readStrikeParams } from "./readStrikeParams";
import { strikeAccuracy } from "./strikeAccuracy";

/** Project the authored event clock without preparing the body or its path. */
export function prepareHumanStrikePunch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPunch.IParams>,
  demand: "clock",
): IAutoMovieIntentTiming | ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult>;
/** Prepares a staged punch with its placement and recovery. */
export function prepareHumanStrikePunch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPunch.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult>;
export function prepareHumanStrikePunch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPunch.IParams>,
  demand?: "clock",
): IAutoMovieIntentTiming | ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const p: IAutoMovieMotionHumanPunch.IParams = context.params;
  if (p.feint !== undefined && (p.feint <= 0 || p.feint >= 1))
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "feint",
      value: p.feint,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "", open: "both" },
      reason: `a feint shows ${p.feint} of the delivery`,
      fix: "give a feint share between 0 and 1",
    }]);
  const stance: IAutoMovieMotionHumanGuard.IStance = AutoMovieMotionHumanGuard.stance(
    context,
  );
  const hand: IAutoMovieMotionHumanPunch.Hand =
    p.hand ?? (p.technique === "uppercut" ? "rear" : "lead");
  const side: AutoMovieHumanSide = stance[hand];
  const effector: IAutoMovieMotionHumanEffector = {
    type: "hand",
    side,
    surface:
      p.technique === "palmHeel"
        ? "palm"
        : p.technique === "backfist"
          ? "handBack"
          : "fist",
  };
  // The manner's aim spread: where this repeat aims within the struck
  // person's region, the owner's seeded strike offset across the region,
  // bounded by its radius, spread by the manner's variation and read at its
  // aim skill. The limb's own endpoint scatter is the strike's
  // (`Weapon.strike`), so none is joined here. An authored aim replaces it.
  const scattered: ReturnType<typeof AutoMovieMotionHumanVariation.strike> | undefined =
    p.at.kind === "person" &&
    typeof p.accuracy !== "object" &&
    (p.manner?.variation ?? 0) > 0
      ? AutoMovieMotionHumanVariation.strike(context, {
          key: "point",
          radius:
            context.performer(p.at.subject).body.surfaces.regions[p.at.region]
              .radius ?? 0,
          scatter: 0,
          manner: {
            variation: p.manner!.variation!,
            ...(p.manner!.aimSkill === undefined
              ? {}
              : { consistency: p.manner!.aimSkill }),
          },
        })
      : undefined;
  if (scattered?.success === false) return scattered;
  const spread: IAutoMovieMotionHumanVariation.ITangent | undefined = scattered?.value;
  // The spread is laid around the author's own point on the region, its
  // `tangent`, as one point on the body's curved surface: the point the
  // struck region's audit reads (`prepareStrikingRegion`).
  const aimed: IAutoMovieHumanoidSurfaces.ITangent | undefined =
    p.at.kind !== "person"
      ? undefined
      : spread === undefined
        ? p.at.tangent
        : {
            up: (p.at.tangent?.up ?? 0) + spread.up,
            out: (p.at.tangent?.out ?? 0) + spread.out,
          };
  const resolved: ReturnType<typeof AutoMovieMotionHumanFrame.of> =
    p.at.kind === "none"
      ? { success: true, value: AutoMovieMotionHumanGuard.opponent(context, { at: p.at, limb: "arm" }) }
      : AutoMovieMotionHumanFrame.of(context, {
          target:
            p.at.kind === "person" && aimed !== undefined
              ? { ...p.at, tangent: aimed }
              : p.at,
          facing: "entry",
        });
  if (!resolved.success) return withContactWarnings(resolved, scattered);
  const target: IAutoMovieMotionFrameTarget = resolved.value;
  // The interrupted strike as it was prepared: a row reads its own hand.
  const before: Partial<IAutoMovieMotionHumanPunch.IParams> | undefined =
    context.entry.from === undefined
      ? undefined
      : readStrikeParams(context.entry.from);
  const duration: ReturnType<typeof AutoMovieMotionHumanGuard.delivery> = AutoMovieMotionHumanGuard.delivery(context, {
    family: "punch",
    contact: "impact",
    side,
    target,
    same:
      hand ===
      (before?.hand ?? (before?.technique === "uppercut" ? "rear" : "lead")),
    lone: STRIKING_RANGES.punchDelivery,
    intervals: {
      same: STRIKING_RANGES.punchSame,
      alternating: STRIKING_RANGES.punchAlternating,
    },
    least: 0.12,
  });
  if (!duration.success)
    return withContactWarnings(duration, scattered, resolved);
  const delivery: number = duration.value;
  const recovery: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.punchRecovery,
  }).value;
  const [drive] = AutoMovieMotionHumanPhases.partition(delivery, [0.5]);
  const [back] = AutoMovieMotionHumanPhases.partition(recovery, [0.5]);
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"deliver" | "drive" | "impact" | "return" | "start" | "end" | "launch" | "recovered", "launch" | "recovered">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "deliver", length: drive, event: false },
        { name: "drive", length: drive, event: false },
        { name: "impact", length: back },
        { name: "return", length: back, event: false },
      ],
      names: { start: "launch", end: "recovered" },
    });
  if (!clock.success)
    return withContactWarnings(clock, scattered, resolved, duration);
  const phases: IAutoMovieMotionHumanPhases<"deliver" | "drive" | "impact" | "return" | "start" | "end" | "launch" | "recovered"> = clock.value;
  if (demand === "clock")
    return { duration: phases.end, events: phases.events() };
  const advance: ReturnType<typeof AutoMovieMotionHumanGuard.advance> | undefined =
    p.feint === undefined
      ? AutoMovieMotionHumanGuard.advance(context, {
          side,
          effector,
          target,
          ...(p.technique === "hook" ? { flexion: PUNCH_HOOK_FLEXION } : {}),
        })
      : undefined;
  if (advance?.success === false)
    return withContactWarnings(advance, scattered, resolved, duration, clock);
  let travel: IAutoMovieVector3 = advance?.value ?? { x: 0, y: 0, z: 0 };
  const airborne: boolean =
    !context.entry.feet.left.planted || !context.entry.feet.right.planted;
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(
    context,
    {
      phases,
    },
  );
  function buildBody(
    stepTravel: IAutoMovieVector3,
    dragEnd: "impact" | "return" = "return",
  ): readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[] {
    const steps: boolean = stepTravel.x !== 0 || stepTravel.z !== 0;
    return [
      ...(steps
        ? [
            AutoMovieMotionHumanStep.shuffle(context, {
              phases,
              travel: stepTravel,
              ...(airborne ? {} : { first: stance.lead }),
              start: "start",
              end: "impact",
              follow: { type: "drag", start: "drive", end: dragEnd },
            }),
          ]
        : airborne
          ? [
              AutoMovieMotionHumanStep.shuffle(context, {
                phases,
                travel: stepTravel,
                start: "start",
                end: "drive",
              }),
            ]
          : []),
      ...(hand === "rear" || p.technique === "hook"
        ? [
            AutoMovieMotionHumanTrunk.turn(context, {
              phases,
              by: {
                type: "yaw",
                degrees: AutoMovieMotionHumanGuard.yaw(PUNCH_TURN[hand], stance.rear),
              },
              start: "start",
              end: "end",
              // The rise is the window's rest before the fall, so the ramps meet
              // at the impact and fill the window exactly.
              rise:
                AutoMovieMotionHumanPhases.span(phases, "start", "end") -
                AutoMovieMotionHumanPhases.span(phases, "impact", "end"),
              fall: AutoMovieMotionHumanPhases.span(phases, "impact", "end"),
            }),
          ]
        : []),
      ...(hand === "rear" && !steps && !airborne
        ? [
            AutoMovieMotionHumanFoot.pivot(context, {
              phases,
              side: stance.rear,
              point: "ball",
              yaw: -STRIKING_STANCE.rearToe,
              start: "start",
              end: "impact",
            }),
            AutoMovieMotionHumanFoot.pivot(context, {
              phases,
              side: stance.rear,
              point: "ball",
              yaw: STRIKING_STANCE.rearToe,
              start: "impact",
              end: "end",
            }),
          ]
        : []),
    ];
  }
  function prepareBodyContext(
    stepTravel: IAutoMovieVector3,
    dragEnd: "impact" | "return" = "return",
  ):
    | {
        ok: true;
        body: readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[];
        over: IAutoMovieMotionHumanActionContext;
      }
    | {
        ok: false;
        body: readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[];
      } {
    const built: readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[] =
      buildBody(stepTravel, dragEnd);
    const preparedParts: IAutoMovieMotionHumanPreparedPart[] = [base];
    for (const part of built) {
      if (!("success" in part)) preparedParts.push(part);
      else if (part.success) preparedParts.push(part.value);
      else return { ok: false, body: built };
    }
    return {
      ok: true,
      body: built,
      over: AutoMovieMotionHumanAuthoring.over(context, preparedParts),
    };
  }
  let dragEnd: "impact" | "return" = "return";
  let bodyState: ReturnType<typeof prepareBodyContext> = prepareBodyContext(
    travel,
    dragEnd,
  );
  if (!bodyState.ok)
    return withContactWarnings(
      AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases,
        base,
        parts: bodyState.body,
      }),
      scattered,
      resolved,
      duration,
      clock,
      advance,
    );
  // When a shuffle step or trunk turn lowers or shifts the shoulder at impact
  // (or the dragging rear foot leaves the pelvis behind the lead step at
  // impact), close the remaining horizontal shortfall within the guard's
  // advance cap; if the split-stance drag still leaves a shortfall or exceeds
  // leg split reach, close the rear foot drag by `impact` so the pelvis carries
  // the full advance without over-splitting the legs.
  if (p.feint === undefined && p.at.kind !== "none") {
    const impactTime: number = phases.time("impact");
    const segments: number =
      context.body.measure.upperArm + context.body.measure.forearm;
    const longest: number = Math.max(
      stance.length,
      2.4 * context.body.measure.shoulderHalfWidth,
    );
    for (let attempt: number = 0; attempt < 3; attempt++) {
      const check = prepareHumanReachMeasuredTarget(bodyState.over, {
        limb: `${side}Arm`,
        side,
        effector,
        align: "contact",
      })(target)(impactTime);
      if (
        !check.success ||
        check.value.measured.distance <=
          segments + AutoMovieCoreFilmTolerance.REFINEMENT
      )
        break;
      const currentLength: number = AutoMovieCoreVector3.length(travel);
      const factor: number = dragEnd === "impact" ? 1 : 0.65;
      const shortfall: number =
        (check.value.measured.distance - segments + 0.015) / factor;
      const toTarget: IAutoMovieVector3 = AutoMovieCoreVector3.horizontal(
        AutoMovieCoreVector3.subtract(check.value.end, check.value.root),
      );
      const toLen: number = AutoMovieCoreVector3.length(toTarget);
      if (toLen <= 1e-6) break;
      const toDir: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
        toTarget,
        1 / toLen,
      );
      const travelDir: IAutoMovieVector3 | undefined =
        currentLength > 1e-6
          ? AutoMovieCoreVector3.scale(travel, 1 / currentLength)
          : undefined;
      const dir: IAutoMovieVector3 =
        travelDir !== undefined &&
        AutoMovieCoreVector3.dot(travelDir, toDir) >= 0.85
          ? travelDir
          : toDir;
      const rawUpdated: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        travel,
        dir,
        shortfall,
      );
      const rawLen: number = AutoMovieCoreVector3.length(rawUpdated);
      const updated: IAutoMovieVector3 =
        rawLen > longest
          ? AutoMovieCoreVector3.scale(rawUpdated, longest / rawLen)
          : rawUpdated;
      if (AutoMovieCoreVector3.distance(updated, travel) <= 1e-4) {
        // Already at the advance cap with a split drag; close the rear-foot
        // drag by `impact` so the pelvis carries 100% of the step without
        // extending past the stance cap.
        if (dragEnd === "return" && currentLength > 1e-6) {
          const closed: ReturnType<typeof prepareBodyContext> =
            prepareBodyContext(travel, "impact");
          if (closed.ok) {
            dragEnd = "impact";
            bodyState = closed;
            continue;
          }
        }
        break;
      }
      const retried: ReturnType<typeof prepareBodyContext> =
        prepareBodyContext(updated, dragEnd);
      if (!retried.ok) {
        if (dragEnd === "return") {
          const closed: ReturnType<typeof prepareBodyContext> =
            prepareBodyContext(updated, "impact");
          if (closed.ok) {
            dragEnd = "impact";
            travel = updated;
            bodyState = closed;
            continue;
          }
        }
        break;
      }
      travel = updated;
      bodyState = retried;
    }
  }
  const body: readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[] =
    bodyState.body;
  const over: IAutoMovieMotionHumanActionContext = bodyState.over;
  const publish = (context as IAutoMovieMotionHumanActionContext & IHumanPlacementBasisContext)[HUMAN_PLACEMENT_BASIS];
  // A simultaneous partner aiming at this body can read the settled entry,
  // shift and trunk while the arm fits to the partner's moving target.
  const prepared: ReturnType<typeof finish> = publish === undefined || p.at.kind !== "person"
    ? finish(() => false)
    : publish(over, phases.end, finish);
  return withContactWarnings(
    prepared,
    scattered,
    resolved,
    duration,
    clock,
    advance,
  );

  function finish(
    borrowed: () => boolean,
  ): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
    try {
      return complete();
    } catch (error: unknown) {
      if (!borrowed() || !(isHumanMotionAbort(error)) || error.structural)
        throw error;
      // Another placed action used this carrier's clock and frames already.
      // Preserve those real tracks and report the incomplete arm fit.
      const filmTime: number = context.offset + phases.time("impact");
      const findings: readonly IHumanMotionAbortFinding[] = error.findings !== undefined
        ? error.findings
        : [{ refusal: error }];
      const errors: readonly IAutoMovieMotionError[] = findings.map(
        (finding: IHumanMotionAbortFinding): IAutoMovieMotionError =>
          toHumanMotionError(
            finding.refusal,
            finding.time ?? filmTime,
            finding.point ?? context.entry.posture.root,
          ),
      );
      return AutoMovieMotionHumanAuthoring.prepareResult(context, {
        family: "punch",
        phases,
        base,
        parts: [...body, { success: false, value: null, errors }],
      });
    }
  }

  function complete(): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
    function drop(): ReturnType<typeof AutoMovieMotionHumanVariation.fault> {
      const pose: ReturnType<typeof AutoMovieMotionHumanPose.add> = AutoMovieMotionHumanPose.add(
        context,
        {
          phases,
          start: "impact",
          end: "end",
          angles: {
            [`${side}UpperArm`]: [PUNCH_GUARD_DROP.upperArm, 0, 0],
            [`${side}LowerArm`]: [PUNCH_GUARD_DROP.lowerArm, 0, 0],
          },
        },
      );
      if (!pose.success) return pose;
      return withContactWarnings(
        AutoMovieMotionHumanVariation.fault(context, {
          key: "guard.drop",
          part: pose.value,
          discipline: STRIKING_DISCIPLINE,
        }),
        pose,
      );
    }
    const stepCut: "impact" | "return" =
      travel.x !== 0 || travel.z !== 0 ? "return" : "impact";
    const prepared: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = AutoMovieMotionHumanAuthoring.prepareResult(context, {
      family: "punch",
      interrupts: defineHumanCuts({
        rows: [
          {
            target: "punch",
            window: { start: "impact", end: 1 },
            blend: 0.12,
            keep: ["stanceFoot"],
          },
          // Allow seamless combat combos from impact (or once a dragging rear
          // foot has replanted at return) into kicks, knees, close strikes,
          // footwork, or guard without waiting for passive recoil.
          { target: "kick", window: { start: stepCut, end: 1 }, blend: 0.12 },
          { target: "knee", window: { start: stepCut, end: 1 }, blend: 0.12 },
          { target: "closeStrike", window: { start: stepCut, end: 1 }, blend: 0.12 },
          { target: "footStrike", window: { start: stepCut, end: 1 }, blend: 0.12 },
          { target: "step", window: { start: stepCut, end: 1 }, blend: 0.12 },
          { target: "guard", window: { start: stepCut, end: 1 }, blend: 0.12 },
          // The defender's own strike returns while the opponent's next
          // strike is read: a defence takes over from the impact.
          { target: "defend", window: { start: "impact", end: 1 }, blend: 0.1 },
        ],
      }),
      phases,
      base,
      parts: [
        ...body,
        arm(),
        // The returning glove may fall below its guard on a seeded strike.
        ...(p.feint === undefined ? [drop()] : []),
        AutoMovieMotionHumanGuard.hold(over, {
          phases,
          start: "start",
          end: "end",
          lead: stance.lead,
          sides: [hand === "lead" ? stance.rear : stance.lead],
        }),
      ],
      decisive: "impact",
    });
    return !prepared.success || aimed === undefined
      ? prepared
      : { ...prepared, value: { ...prepared.value, aimed } };
  }

  function arm(): ReturnType<typeof AutoMovieMotionHumanWeapon.strike<string>> {
    const baseStrike = {
      phases,
      limb: `${side}Arm` as const,
      effector,
      target,
      ...strikeAccuracy(p),
      // A strike at another performer commits its launch aim and adjusts only
      // for target motion perceived before the visual reaction window.
      ...(p.at.kind === "person" && p.feint === undefined
        ? { tracking: "corrected" as const }
        : {}),
      peak: STRIKING_RANGES.punchPeak,
      start: "start" as const,
      time: "impact" as const,
      end: "end" as const,
    };
    const primaryBend =
      p.technique === "hook"
        ? ({ type: "forearmLevel" } as const)
        : p.technique === "uppercut"
          ? ({ type: "preset", preset: "tucked" } as const)
          : p.technique === "hammerfist"
            ? ({ type: "preset", preset: "front" } as const)
            : ({ type: "strain" } as const);
    const primary = AutoMovieMotionHumanWeapon.strike(over, {
      ...baseStrike,
      bend: primaryBend,
    });
    if (
      primary.success ||
      (p.technique !== "hook" && p.technique !== "uppercut") ||
      !primary.errors.some(
        (error: IAutoMovieMotionError): boolean =>
          error.axis === "elbow" ||
          (error.kind === "reach" && error.axis.startsWith("keys[")),
      )
    )
      return primary;
    // When a constrained elbow preset (level forearm on a hook, tucked elbow on
    // an uppercut) cannot clear the trunk or ROM against an offset/stature-
    // mismatched target, fall back to the natural least-strain elbow fit.
    const fallback = AutoMovieMotionHumanWeapon.strike(over, {
      ...baseStrike,
      bend: { type: "strain" },
    });
    return fallback.success ? fallback : primary;
  }
}

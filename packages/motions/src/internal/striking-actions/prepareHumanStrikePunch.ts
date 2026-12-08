import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPunch,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import {
  AutoMovieMotionHumanBase,
} from "../../authoring/AutoMovieMotionHumanBase";
import {
  AutoMovieMotionHumanCut,
} from "../../authoring/AutoMovieMotionHumanCut";
import {
  AutoMovieMotionHumanFoot,
} from "../../authoring/AutoMovieMotionHumanFoot";
import {
  AutoMovieMotionHumanFrame,
} from "../../authoring/AutoMovieMotionHumanFrame";
import {
  AutoMovieMotionHumanGuard,
} from "../../authoring/AutoMovieMotionHumanGuard";
import {
  AutoMovieMotionHumanPhases,
} from "../../authoring/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanPose,
} from "../../authoring/AutoMovieMotionHumanPose";
import {
  AutoMovieMotionHumanStep,
} from "../../authoring/AutoMovieMotionHumanStep";
import {
  AutoMovieMotionHumanTrunk,
} from "../../authoring/AutoMovieMotionHumanTrunk";
import {
  AutoMovieMotionHumanVariation,
} from "../../authoring/AutoMovieMotionHumanVariation";
import {
  AutoMovieMotionHumanWeapon,
} from "../../authoring/AutoMovieMotionHumanWeapon";
import {
  AutoMovieMotionHumanRefusal,
} from "../../law/AutoMovieMotionHumanRefusal";
import { STRIKING_DISCIPLINE } from "./STRIKING_DISCIPLINE";
import { STRIKING_RANGES } from "./STRIKING_RANGES";
import { STRIKING_MISS } from "./STRIKING_MISS";
import { STRIKING_STANCE } from "./STRIKING_STANCE";
import { PUNCH_GUARD_DROP } from "./prepare-human-strike-punch/PUNCH_GUARD_DROP";
import { PUNCH_HOOK_FLEXION } from "./prepare-human-strike-punch/PUNCH_HOOK_FLEXION";
import { PUNCH_TURN } from "./prepare-human-strike-punch/PUNCH_TURN";

/** Prepares a staged punch with its placement and recovery. */
export function prepareHumanStrikePunch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPunch.IParams>,
): IAutoMovieMotionHumanPrepared {
  const p: IAutoMovieMotionHumanPunch.IParams = context.params;
  if (p.feint !== undefined && (p.feint <= 0 || p.feint >= 1))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "feint",
      value: p.feint,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "", open: "both" },
      reason: `a feint shows ${p.feint} of the delivery`,
      fix: "give a feint share between 0 and 1",
    });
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
  const target: IAutoMovieMotionFrameTarget =
    p.at.kind === "none"
      ? AutoMovieMotionHumanGuard.opponent(context, { at: p.at, limb: "arm" })
      : AutoMovieMotionHumanFrame.of(context, {
          target: p.at,
          facing: "entry",
        });
  const before: Partial<IAutoMovieMotionHumanPunch.IParams> | undefined =
    context.entry.from?.params;
  const delivery: number = AutoMovieMotionHumanGuard.delivery(context, {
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
  const recovery: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.punchRecovery,
  }).value;
  const [drive] = AutoMovieMotionHumanPhases.partition(delivery, [0.5]);
  const [back] = AutoMovieMotionHumanPhases.partition(recovery, [0.5]);
  const phases: IAutoMovieMotionHumanPhases<
    "deliver" | "drive" | "impact" | "return" | "start" | "end" | "launch" | "recovered"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "deliver", length: drive, event: false },
      { name: "drive", length: drive, event: false },
      { name: "impact", length: back },
      { name: "return", length: back, event: false },
    ],
    names: { start: "launch", end: "recovered" },
  });
  const travel: IAutoMovieVector3 =
    p.feint === undefined
      ? AutoMovieMotionHumanGuard.advance(context, {
          side,
          effector,
          target,
          ...(p.technique === "hook" ? { flexion: PUNCH_HOOK_FLEXION } : {}),
        })
      : { x: 0, y: 0, z: 0 };
  const steps: boolean = travel.x !== 0 || travel.z !== 0;
  const airborne: boolean =
    !context.entry.feet.left.planted || !context.entry.feet.right.planted;
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(
    context,
    {
      phases,
    },
  );
  const body: readonly IAutoMovieMotionHumanPreparedPart[] = [
    ...(steps
      ? [
          AutoMovieMotionHumanStep.shuffle(context, {
            phases,
            travel,
            first: stance.lead,
            start: "start",
            end: "impact",
            follow: { type: "drag", start: "drive", end: "return" },
          }),
        ]
      : airborne
        ? [
            AutoMovieMotionHumanStep.shuffle(context, {
              phases,
              travel,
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
            rise: AutoMovieMotionHumanPhases.span(phases, "start", "impact"),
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
  const over: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(
    context,
    [base, ...body],
  );
  // The manner's aim spread: where repeats aim within a person's region, a
  // seeded draw on its tangent plane of the aimed scatter over the arm's
  // length at the aim skill, scaled by the manner's variation and bounded by
  // the struck body's head radius, a region's half width. An authored aim
  // replaces it.
  const spread: number = p.manner?.variation ?? 0;
  const aim: { x: number; z: number } | undefined =
    typeof p.accuracy === "object"
      ? { x: p.accuracy.x, z: p.accuracy.z }
      : spread > 0 && p.at.kind === "person"
        ? ((): { x: number; z: number } => {
            const level: number = p.manner?.aimSkill ?? context.skill.p;
            const drawn = AutoMovieMotionHumanVariation.offset(context, {
              key: "punch.aim",
              deviation:
                spread *
                AutoMovieMotionHumanVariation.accuracy(context, {
                  distance: context.body.measure.upperArm + context.body.measure.forearm,
                  target: 0,
                  ...(p.manner?.aimSkill === undefined
                    ? {}
                    : {
                        skill: {
                          ...context.skill,
                          p: level,
                          axes: Object.fromEntries(
                            Object.keys(context.skill.axes).map((axis) => [axis, level]),
                          ) as typeof context.skill.axes,
                        },
                      }),
                }).scatter,
              bound: context.performer(p.at.subject).body.measure.headRadius,
              dimensions: 2,
            });
            return { x: drawn.offset[0]!, z: drawn.offset[1]! };
          })()
        : undefined;
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        {
          target: "punch",
          window: { start: "impact", end: 1 },
          blend: 0.12,
          keep: ["stanceFoot"],
        },
      ],
    }),
    phases,
    base,
    parts: [
      ...body,
      AutoMovieMotionHumanWeapon.strike(over, {
        phases,
        limb: `${side}Arm`,
        effector,
        target,
        outcome:
          p.feint !== undefined
            ? { type: "feint", share: p.feint }
            : p.accuracy === "graze"
              ? { type: "graze" }
              : p.accuracy === "miss"
                ? { type: "miss", clearance: STRIKING_MISS }
                : p.at.kind === "person"
                  ? { type: "stop" }
                  : p.at.kind === "none"
                    ? { type: "extend" }
                    : { type: "land" },
        peak: STRIKING_RANGES.punchPeak,
        start: "start",
        time: "impact",
        end: "end",
        bend:
          p.technique === "hook"
            ? { type: "forearmLevel" }
            : p.technique === "uppercut"
              ? { type: "preset", preset: "tucked" }
              : p.technique === "hammerfist"
                ? { type: "preset", preset: "front" }
                : { type: "strain" },
        ...(aim === undefined ? {} : { aim }),
      }),
      // The striking discipline's guard drop: the returning glove held low
      // before it reaches the guard, weighed by the performer's skill and
      // shown in a seeded share of punches. A feint never lands to drop.
      ...(p.feint === undefined
        ? [
            AutoMovieMotionHumanVariation.fault(context, {
              key: "guard.drop",
              part: AutoMovieMotionHumanPose.add(context, {
                phases,
                start: "impact",
                end: "end",
                angles: {
                  [`${side}UpperArm`]: [PUNCH_GUARD_DROP.upperArm, 0, 0],
                  [`${side}LowerArm`]: [PUNCH_GUARD_DROP.lowerArm, 0, 0],
                },
              }),
              discipline: STRIKING_DISCIPLINE,
            }),
          ]
        : []),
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
}

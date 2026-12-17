import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanWeapon,
} from "@automovie/interface";

import { AutoMovieMotionHumanGuard } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanWeapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";
import { STRIKING_DISCIPLINE } from "./STRIKING_DISCIPLINE";
import { STRIKING_RANGES } from "./STRIKING_RANGES";
import { pivotFoot } from "./pivotFoot";
import { strikeAccuracy } from "./strikeAccuracy";
import { strikeTarget } from "./strikeTarget";

/**
 * The trunk's turn behind each hand: twice the coached stance's 30 degrees for
 * the rear shoulder, and once the other way for a lead hook.
 */
const TURN: Readonly<Record<IAutoMovieMotionHumanPunch.Hand, number>> = {
  rear: 60,
  lead: -30,
};

/** The rear foot's coached turn out, undone as the rear shoulder comes through. */
const REAR_TOE: number = 45;

/**
 * The elbow each punch lands with (IBA coaching manual, pp. 42 to 45): a hook
 * level, an uppercut tucked, a hammerfist in front and the rest nearly straight.
 */
const BENDS: Readonly<
  Partial<
    Record<
      IAutoMovieMotionHumanPunch.Technique,
      IAutoMovieMotionHumanReach.IElbow
    >
  >
> = {
  hook: { type: "forearmLevel" },
  uppercut: { type: "preset", preset: "tucked" },
  hammerfist: { type: "preset", preset: "front" },
};

const SURFACES: Readonly<
  Partial<Record<IAutoMovieMotionHumanPunch.Technique, "palm" | "handBack">>
> = { palmHeel: "palm", backfist: "handBack" };

const CUTS = defineHumanCuts({
  rows: [
    {
      target: "punch",
      window: { start: "impact", end: 1 },
      blend: 0.12,
      keep: ["stanceFoot"],
    },
    { target: "kick", window: { start: "impact", end: 1 }, blend: 0.12 },
    { target: "knee", window: { start: "impact", end: 1 }, blend: 0.12 },
    { target: "closeStrike", window: { start: "impact", end: 1 }, blend: 0.12 },
    { target: "footStrike", window: { start: "impact", end: 1 }, blend: 0.12 },
    { target: "step", window: { start: "impact", end: 1 }, blend: 0.12 },
    { target: "guard", window: { start: "impact", end: 1 }, blend: 0.12 },
    { target: "defend", window: { start: "impact", end: 1 }, blend: 0.1 },
  ],
});

/** Drive one hand onto the target behind the trunk's turn and bring it back. */
export function playPunch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPunch.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanPunch.IParams = context.params;
  const hand: IAutoMovieMotionHumanPunch.Hand =
    p.hand ?? (p.technique === "uppercut" ? "rear" : "lead");
  const half: IAutoMovieMotionHumanPhases.Length =
    AutoMovieMotionHumanGuard.delivery({
      family: "punch",
      contact: "impact",
      side: AutoMovieMotionHumanGuard.stance(hand),
      lone: STRIKING_RANGES.punchDelivery,
      intervals: {
        same: STRIKING_RANGES.punchSame,
        alternating: STRIKING_RANGES.punchAlternating,
      },
      least: 0.12,
      share: 0.5,
    });
  const { outcome, aim }: ReturnType<typeof strikeAccuracy> = strikeAccuracy(p);
  const spread: IAutoMovieMotionHumanWeapon.IAim | undefined =
    p.at.kind === "person" && p.manner?.variation !== undefined
      ? {
          x: aim?.x ?? 0,
          z: aim?.z ?? 0,
          variation: p.manner.variation,
          ...(p.manner.aimSkill === undefined
            ? {}
            : { skill: p.manner.aimSkill }),
        }
      : aim;
  return performLayered(context, {
    family: "punch",
    decisive: "impact",
    interrupts: CUTS,
    timing: {
      phases: [
        { name: "deliver", length: half, event: false },
        { name: "drive", length: half, event: false },
        {
          name: "impact",
          length: { type: "range", range: STRIKING_RANGES.punchRecovery },
        },
      ],
      names: { start: "launch", end: "recovered" },
    },
    body: [
      ...(hand === "rear"
        ? [
            actBySide({ type: "stance", foot: "rear" }, (side) =>
              AutoMovieMotionHumanBase.footwork({
                start: "start",
                end: "end",
                steps: [
                  pivotFoot({
                    side,
                    yaw: side === "right" ? REAR_TOE : -REAR_TOE,
                    leave: "start",
                    time: "impact",
                  }),
                  pivotFoot({
                    side,
                    yaw: side === "right" ? -REAR_TOE : REAR_TOE,
                    leave: "impact",
                    time: "end",
                  }),
                ],
              })),
          ]
        : []),
      ...(hand === "rear" || p.technique === "hook"
        ? [
            actBySide({ type: "stance", foot: "rear" }, (rear) =>
              AutoMovieMotionHumanTrunk.turn({
                start: "start",
                end: "end",
                rise: { start: "start", end: "impact" },
                fall: { start: "impact", end: "end" },
                by: {
                  type: "yaw",
                  degrees: rear === "right" ? TURN[hand] : -TURN[hand],
                },
              })),
          ]
        : []),
    ],
    limbs: [
      AutoMovieMotionHumanGuard.hold({
        start: "start",
        end: "end",
        hand: hand === "lead" ? "rear" : "lead",
      }),
      actBySide(AutoMovieMotionHumanGuard.stance(hand), (side) =>
        AutoMovieMotionHumanWeapon.strike({
          limb: `${side}Arm`,
          effector: effectorOf(p.technique, side),
          target: strikeTarget(p.at),
          outcome,
          ...(spread === undefined ? {} : { aim: spread }),
          ...(p.at.kind === "person" && p.feint === undefined
            ? { tracking: "corrected" }
            : {}),
          peak: STRIKING_RANGES.punchPeak,
          bend: BENDS[p.technique] ?? { type: "strain" },
          ...(p.feint === undefined ? { recourse: ["step"] } : {}),
          telegraph:
            p.technique === "straight" && hand === "lead" ? 0.4 : 0.6,
          start: "start",
          time: "impact",
          end: "end",
        })),
    ],
    ...(p.feint === undefined
      ? {
          effects: [
            actBySide(AutoMovieMotionHumanGuard.stance(hand), (side) =>
              AutoMovieMotionHumanPose.add({
                start: "impact",
                end: "end",
                peak: AutoMovieMotionHumanVariation.fault({
                  key: "guard.drop",
                  discipline: STRIKING_DISCIPLINE,
                }),
                angles: {
                  [`${side}UpperArm`]: [GUARD_DROP.upperArm, 0, 0],
                  [`${side}LowerArm`]: [GUARD_DROP.lowerArm, 0, 0],
                },
              })),
          ],
        }
      : {}),
  });
}

/**
 * How far the returning glove falls below the chin when the fault shows at full
 * weight, degrees at the shoulder and the elbow (provisional, missing: a measured
 * depth of the dropped guard).
 */
const GUARD_DROP = { upperArm: -25, lowerArm: -20 } as const;

function effectorOf(
  technique: IAutoMovieMotionHumanPunch.Technique,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanEffector {
  return { type: "hand", side, surface: SURFACES[technique] ?? "fist" };
}

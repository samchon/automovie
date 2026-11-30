import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanKnee,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGuard } from "../../authoring/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanWeapon } from "../../authoring/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { STRIKING_DISCIPLINE } from "./STRIKING_DISCIPLINE";
import { STRIKING_RANGES } from "./STRIKING_RANGES";

/*
 * A knee strike (`IAutoMovieMotionHumanKnee`): the knee driven up and forward
 * onto the target, the shank folded under it (`AutoMovieMotionHumanWeapon.strike`),
 * the trunk leaning back over the support foot and the support heel rising.
 * At a person, both palms take either side of the other's neck, the clinch,
 * by the end of the lift and let go at the contact; at anything else both
 * gloves keep the guard.
 *
 * Timing (the kickboxing research): the knee rises through the round kick's
 * chamber only, so it lands at the chamber key (the preparation 0.074 s and
 * 14 % of the 1.02 s execution) and recoils over the kick's 0.65 s, each read
 * at the performer's skill (`STRIKING_RANGES`). GLORY allows one knee per
 * clinch, which the kickboxing rules check.
 */
export const knee: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanKnee.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "knee",
    interrupts: {},
    discipline: STRIKING_DISCIPLINE,
    plan: planKnee,
  });

/*
 * The chamber's share of the kick's delivery (Gavagan and Sayers 2017).
 */
const CHAMBER: number = (0.074 + 0.14 * 1.02) / (0.074 + 0.25 * 1.02);

/*
 * The share of the way out the thigh's lift takes, before the hips drive in
 * (provisional reading of the clinch knee).
 */
const LIFT: number = 0.6;

/*
 * The trunk's back lean and the support heel's raise at the contact, degrees
 * (provisional readings of coaching photographs).
 */
const LEAN: number = 10;
const RAISE: number = 15;

function planKnee(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKnee.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanKnee.IParams = context.params;
  if (p.at.kind === "none")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: p.at.kind,
      reason: "a knee strike lands on something within the thigh's reach",
      fix: "aim the knee at a person, a prop or a point",
    });
  const stance: IAutoMovieMotionHumanGuard.IStance =
    AutoMovieMotionHumanGuard.stance(context);
  const side: AutoMovieHumanSide = p.leg === "lead" ? stance.lead : stance.rear;
  const support: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(
    context,
    {
      target: p.at,
      facing: "entry",
    },
  );
  const delivery: number =
    CHAMBER *
    AutoMovieMotionHumanVariation.quantity(context, {
      range: STRIKING_RANGES.kickDelivery,
    }).value;
  const recoil: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.kickRecoil,
  }).value;
  const phases: IAutoMovieMotionHumanPhases<
    "lift" | "drive" | "impact" | "start" | "end" | "launch" | "recovered"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lift", length: LIFT * delivery, event: false },
      { name: "drive", length: (1 - LIFT) * delivery, event: false },
      { name: "impact", length: recoil },
    ],
    names: { start: "launch", end: "recovered" },
  });
  const parts: IAutoMovieMotionHumanAuthoring.IPart[] = [
    AutoMovieMotionHumanWeapon.strike(context, {
      phases,
      limb: `${side}Leg`,
      effector: { type: "knee", side },
      target,
      outcome: p.at.kind === "person" ? { type: "stop" } : { type: "land" },
      peak: STRIKING_RANGES.kickPeak,
      from: "start",
      at: "impact",
      to: "end",
    }),
    AutoMovieMotionHumanTrunk.lean(context, {
      phases,
      toward: { type: "target", target, away: true },
      angle: LEAN,
      from: "start",
      to: "end",
      rise: phases.at("impact"),
      fall: phases.duration - phases.at("impact"),
    }),
  ];
  const ankle: IAutoMovieMotionHumanLimits.IRange | undefined =
    AutoMovieMotionHumanLimits.of(context).joints[`${support}Foot`]?.flexion;
  const raise: number = Math.max(
    0,
    Math.min(RAISE, -(ankle?.minimum ?? -RAISE)),
  );
  if (raise > 0)
    parts.push(
      AutoMovieMotionHumanFoot.rock(context, {
        phases,
        side: support,
        point: "ball",
        angle: raise,
        from: "start",
        peak: "impact",
        to: "end",
      }),
    );
  if (p.at.kind === "person") {
    const subject: string = p.at.subject;
    for (const hand of ["left", "right"] as const)
      parts.push(
        AutoMovieMotionHumanReach.arm(context, {
          phases,
          side: hand,
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "hand", side: hand, surface: "palm" },
                target: AutoMovieMotionHumanFrame.of(context, {
                  target: {
                    kind: "person",
                    subject,
                    region: hand === "left" ? "neckRight" : "neckLeft",
                  },
                }),
                align: "contact",
                track: "live",
              },
              at: "drive",
              until: "impact",
            },
          ],
          from: "start",
          back: "end",
        }),
      );
  } else
    parts.push(
      AutoMovieMotionHumanGuard.hold(context, {
        phases,
        from: "start",
        to: "end",
        lead: stance.lead,
      }),
    );
  const base: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const contacts: IAutoMovieMotionHumanActionPlan["contacts"] =
    raise <= 0
      ? base.contacts
      : base.contacts.map(
          (
            window: IAutoMovieMotionHumanContactWindow,
          ): IAutoMovieMotionHumanContactWindow =>
            window.part === `${support}Foot` && window.kind === "plant"
              ? { ...window, socket: "ball" }
              : window,
        );
  return {
    phases,
    base: { ...base, contacts },
    parts,
    decisive: "impact",
  };
}

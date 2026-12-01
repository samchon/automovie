import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanWeapon,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGuard } from "../../authoring/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanWeapon } from "../../authoring/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { STRIKING_DISCIPLINE } from "./STRIKING_DISCIPLINE";
import { STRIKING_RANGES } from "./STRIKING_RANGES";

/*
 * A kick (`IAutoMovieMotionHumanKick`): the round kick's lower shin or the
 * push kick's ball of the foot driven onto the target through a chamber, the
 * knee raised before the hips, and recoiled to the replant
 * (`AutoMovieMotionHumanWeapon.strike`), both gloves at the guard (the
 * kick-guard decision of the kickboxing research). A round kick turns the
 * support foot out on its ball and raises its heel.
 *
 * Timing (Gavagan and Sayers 2017): the preparation 0.074 s and the chamber,
 * 14 % of the 1.02 s execution, reach the chamber; the extension, 11 %, the
 * contact; the recoil takes 0.65 s, each read at the performer's skill
 * (`STRIKING_RANGES`). The round kick lands at the leg's default share of its
 * peak speed (`strike.impactSpeed.leg`, 0.55), the push kick at 0.8, as it
 * drives through. A round kick entered before another round kick's chamber
 * redirects it, landing at what is left of that kick's delivery.
 */
export const kick: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanKick.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "kick",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        {
          target: "kick",
          window: { start: 0, end: "chamber" },
          kind: "redirect",
          entry: 0,
        },
      ],
    }),
    discipline: STRIKING_DISCIPLINE,
    plan: planKick,
  });

/*
 * The chamber's share of the delivery: the preparation and the chamber over
 * the preparation, the chamber and the extension (Gavagan and Sayers 2017).
 */
const CHAMBER: number = (0.074 + 0.14 * 1.02) / (0.074 + 0.25 * 1.02);

/*
 * The round kick's striking point, a share of the shin from the knee; the
 * push kick's contact speed share (provisional, missing: a measured teep).
 */
const SHIN: number = 0.7;
const PUSH: number = 0.8;

/*
 * The round kick's support foot: its turn out on the ball and its heel raise
 * at the contact, degrees (provisional readings of the pivot on the ball).
 */
const PIVOT: number = 60;
const RAISE: number = 15;

/*
 * The shortest delivery a redirect leaves a kick, seconds.
 */
const SHORTEST: number = 0.12;

function planKick(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKick.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanKick.IParams = context.params;
  if (p.feint !== undefined && !(p.feint > 0 && p.feint <= CHAMBER))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "feint",
      value: p.feint,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: CHAMBER,
        unit: "",
        open: "minimum",
      },
      reason: `a kick's feint shows the chamber, at most ${CHAMBER} of the delivery`,
      fix: "give a feint share above 0 and no later than the chamber",
    });
  if (p.at.kind === "none")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: p.at.kind,
      reason: "a kick lands on something",
      fix: "aim the kick at a person, a prop or a point",
    });
  const stance: IAutoMovieMotionHumanGuard.IStance =
    AutoMovieMotionHumanGuard.stance(context);
  const round: boolean = p.technique === "round";
  const which: "lead" | "rear" = p.leg ?? (round ? "rear" : "lead");
  const side: AutoMovieHumanSide = which === "lead" ? stance.lead : stance.rear;
  const support: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(
    context,
    {
      target: p.at,
      facing: "entry",
    },
  );
  const delivery: number = deliver(context);
  const recoil: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.kickRecoil,
  }).value;
  const phases: IAutoMovieMotionHumanPhases<
    "lift" | "chamber" | "impact" | "start" | "end" | "launch" | "recovered"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lift", length: CHAMBER * delivery, event: false },
      { name: "chamber", length: (1 - CHAMBER) * delivery },
      { name: "impact", length: recoil },
    ],
    names: { start: "launch", end: "recovered" },
  });
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  const outcome: IAutoMovieMotionHumanWeapon.IOutcome =
    p.feint !== undefined
      ? { type: "feint", share: p.feint }
      : p.at.kind === "person"
        ? { type: "stop" }
        : { type: "land" };
  const parts: IAutoMovieMotionHumanAuthoring.IPart[] = [
    AutoMovieMotionHumanGuard.hold(context, {
      phases,
      from: "start",
      to: "end",
      lead: stance.lead,
    }),
    AutoMovieMotionHumanWeapon.strike(context, {
      phases,
      limb: `${side}Leg`,
      effector: round
        ? { type: "shin", side, at: SHIN }
        : { type: "foot", side, point: "ball" },
      target,
      outcome,
      peak: STRIKING_RANGES.kickPeak,
      from: "start",
      at: "impact",
      to: "end",
      ...(round ? {} : { impact: PUSH }),
      // The chamber: the knee raised toward a point a thigh's length before
      // the hips, at their height.
      windup: {
        bend: {
          type: "pole",
          target: {
            type: "offset",
            of: { type: "root" },
            transform: {
              position: { x: 0, y: 0, z: m.thigh },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        },
      },
    }),
  ];
  const base: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanBase.entered(context, { phases });
  let contacts: IAutoMovieMotionHumanActionPlan["contacts"] = base.contacts;
  if (round && p.feint === undefined) {
    const joints: IAutoMovieMotionHumanLimits["joints"] =
      AutoMovieMotionHumanLimits.of(context).joints;
    const hip: IAutoMovieMotionHumanLimits.IRange | undefined =
      joints[`${support}UpperLeg`]?.twist;
    const ankle: IAutoMovieMotionHumanLimits.IRange | undefined =
      joints[`${support}Foot`]?.flexion;
    // The foot's turn and counterturn must both fit its hip's range.
    const pivot: number = Math.max(
      0,
      Math.min(PIVOT, hip?.maximum ?? PIVOT, -(hip?.minimum ?? -PIVOT)),
    );
    const raise: number = Math.max(
      0,
      Math.min(RAISE, -(ankle?.minimum ?? -RAISE)),
    );
    if (pivot > 0)
      parts.push(
        AutoMovieMotionHumanFoot.pivot(context, {
          phases,
          side: support,
          point: "ball",
          yaw: pivot,
          from: "start",
          to: "impact",
        }),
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
    if (pivot > 0)
      parts.push(
        AutoMovieMotionHumanFoot.pivot(context, {
          phases,
          side: support,
          point: "ball",
          yaw: -pivot,
          from: "impact",
          to: "end",
        }),
      );
    if (pivot > 0 || raise > 0)
      contacts = base.contacts.map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow =>
          window.part === `${support}Foot` && window.kind === "plant"
            ? { ...window, kind: pivot > 0 ? "pivot" : "plant", socket: "ball" }
            : window,
      );
  }
  return {
    phases,
    base: { ...base, contacts },
    parts,
    decisive: "impact",
  };
}

/*
 * The delivery, launch to contact: a redirect's (entered from a round kick
 * before its chamber) is what is left of that kick's delivery, never under
 * `SHORTEST`; else the round kick's measured delivery at the skill.
 */
function deliver(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKick.IParams>,
): number {
  const delivery: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.kickDelivery,
  }).value;
  const from: IAutoMovieMotionHumanActionContext["entry"]["from"] =
    context.entry.from;
  if (from === undefined || from.family !== "kick") return delivery;
  const contact: number | undefined = from.plan.events.find(
    (event): boolean => event.name === "impact",
  )?.share;
  if (contact === undefined) return delivery;
  return Math.max(SHORTEST, (contact - from.share) * from.plan.duration);
}

import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGuard } from "../../authoring/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanWeapon } from "../../authoring/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { STRIKING_DISCIPLINE } from "./STRIKING_DISCIPLINE";
import { STRIKING_RANGES } from "./STRIKING_RANGES";
import { STRIKING_STANCE } from "./STRIKING_STANCE";

/*
 * The shortest delivery a combination leaves a punch, seconds, and how far a
 * missed punch passes its target, metres (Liles, stage combat: 15 to 20 cm).
 */
const SHORTEST: number = 0.12;
const MISS: number = 0.15;

/*
 * A punch (`IAutoMovieMotionHumanPunch`): the hand's surface driven onto the
 * target and back to the guard (`AutoMovieMotionHumanWeapon.strike`), the
 * other glove at the guard (`AutoMovieMotionHumanGuard.hold`), the trunk
 * turned to carry the striking shoulder, a rear-hand punch pivoting the rear
 * foot on its ball, and a punch out of reach stepping the lead foot in with
 * the rear dragged after it (`AutoMovieMotionHumanStep.shuffle`, the IBA
 * stepping jab).
 *
 * Techniques (IBA coaching manual pp. 42 to 45): a straight lands nearly
 * extended along the line, a hook with the forearm level and the elbow out,
 * an uppercut rising with the elbow tucked; the close hand strikes land the
 * palm's heel, the back of the fist or its little-finger edge.
 */
export const punch: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPunch.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "punch",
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
    discipline: STRIKING_DISCIPLINE,
    plan: planPunch,
  });

function planPunch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPunch.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanPunch.IParams = context.params;
  if (p.feint !== undefined && !(p.feint > 0 && p.feint < 1))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "feint",
      value: p.feint,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "", open: "both" },
      reason: `a feint shows ${p.feint} of the delivery`,
      fix: "give a feint share between 0 and 1",
    });
  const stance: IAutoMovieMotionHumanGuard.IStance = AutoMovieMotionHumanGuard.stance(context);
  const which: "lead" | "rear" = hand(p);
  const side: AutoMovieHumanSide = which === "lead" ? stance.lead : stance.rear;
  const target: IAutoMovieMotionFrameTarget =
    p.at.kind === "none"
      ? shadow(context, stance)
      : AutoMovieMotionHumanFrame.of(context, { target: p.at, facing: "entry" });
  const reach: IAutoMovieMotionHumanReach.IMeasured = AutoMovieMotionHumanReach.measure(
    context,
    { limb: `${side}Arm`, side, target, seconds: 0, effector: surface(p.technique, side) },
  );
  const delivery: number = deliver(context, which, reach, stance, target);
  const recovery: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.punchRecovery,
  }).value;
  const phases: IAutoMovieMotionHumanPhases<
    "deliver" | "drive" | "impact" | "return" | "start" | "end" | "launch" | "recovered"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "deliver", length: delivery / 2, event: false },
      { name: "drive", length: delivery / 2, event: false },
      { name: "impact", length: recovery / 2 },
      { name: "return", length: recovery / 2, event: false },
    ],
    names: { start: "launch", end: "recovered" },
  });
  const steps: boolean = reach.slack < 0 && p.feint === undefined;
  // A foot the cut left in the air (a stepping jab's dragging rear foot).
  const airborne: boolean = !context.entry.feet.left.planted || !context.entry.feet.right.planted;
  const parts: IAutoMovieMotionHumanAuthoring.IPart[] = [
    AutoMovieMotionHumanWeapon.strike(context, {
      phases,
      limb: `${side}Arm`,
      effector: surface(p.technique, side),
      target,
      outcome: outcome(p),
      peak: STRIKING_RANGES.punchPeak,
      from: "start",
      at: "impact",
      to: "end",
      bend: bend(p.technique),
      ...(typeof p.accuracy === "object" ? { aim: { x: p.accuracy.x, z: p.accuracy.z } } : {}),
    }),
    AutoMovieMotionHumanGuard.hold(context, {
      phases,
      from: "start",
      to: "end",
      lead: stance.lead,
      sides: [side === "left" ? "right" : "left"],
    }),
  ];
  // The trunk carries the striking shoulder: a rear-hand punch turns the rear
  // shoulder forward through the stance's turn twice over (square and past),
  // a lead hook turns the other way by the stance's turn; positive turns
  // toward the performer's left.
  const turn: number =
    which === "rear"
      ? 2 * STRIKING_STANCE.turn
      : p.technique === "hook"
        ? -STRIKING_STANCE.turn
        : 0;
  if (turn !== 0)
    parts.push(
      AutoMovieMotionHumanTrunk.turn(context, {
        phases,
        by: { type: "yaw", degrees: stance.lead === "left" ? turn : -turn },
        from: "start",
        to: "end",
        rise: phases.at("impact"),
        fall: phases.duration - phases.at("impact"),
      }),
    );
  // A punch entered with a foot in the air sets it down by mid-delivery.
  if (airborne && !steps)
    parts.push(
      AutoMovieMotionHumanStep.shuffle(context, {
        phases,
        travel: { x: 0, y: 0, z: 0 },
        from: "start",
        to: "drive",
      }),
    );
  // A rear-hand punch thrown in place on planted feet pivots the rear foot
  // on its ball, toes in until they point along the line, and back as the
  // hand returns.
  if (which === "rear" && !steps && !airborne)
    parts.push(
      AutoMovieMotionHumanFoot.pivot(context, {
        phases,
        side: stance.rear,
        point: "ball",
        yaw: -STRIKING_STANCE.rearToe,
        from: "start",
        to: "impact",
      }),
      AutoMovieMotionHumanFoot.pivot(context, {
        phases,
        side: stance.rear,
        point: "ball",
        yaw: STRIKING_STANCE.rearToe,
        from: "impact",
        to: "end",
      }),
    );
  // Out of the arm's reach, the lead foot steps in by what the arm lacks, up
  // to the stance's length, toward the target, and the rear foot drags from
  // mid-delivery to mid-return.
  if (steps) {
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieMotionHumanFrame.at(context, { target, seconds: 0 }).position,
      context.entry.posture.root,
    );
    const flat: IAutoMovieVector3 = { x: toward.x, y: 0, z: toward.z };
    if (AutoMovieEngineVector3.length(flat) > 0)
      parts.push(
        AutoMovieMotionHumanStep.shuffle(context, {
          phases,
          travel: AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.normalize(flat),
            Math.min(-reach.slack, stance.length),
          ),
          first: stance.lead,
          from: "start",
          to: "impact",
          follow: { type: "drag", from: "drive", to: "return" },
        }),
      );
  }
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts,
    decisive: "impact",
  };
}

/*
 * The hand a punch's parameters resolve to: lead for a straight or a hook,
 * rear for an uppercut, when absent.
 */
function hand(p: IAutoMovieMotionHumanPunch.IParams): "lead" | "rear" {
  return p.hand ?? (p.technique === "uppercut" ? "rear" : "lead");
}

/*
 * A shadow punch's target: before the performer along the stance's line, at
 * shoulder height, at nine tenths of the arm plus half the shoulders' width,
 * where an opponent's chin stands at punching range.
 */
function shadow(
  context: IAutoMovieMotionHumanActionContext,
  stance: IAutoMovieMotionHumanGuard.IStance,
): IAutoMovieMotionFrameTarget {
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] = context.body.measure;
  const range: number = 0.9 * (m.upperArm + m.forearm) + 0.5 * m.shoulderHalfWidth;
  const root: IAutoMovieVector3 = context.entry.posture.root;
  return {
    type: "world",
    transform: {
      position: {
        x: root.x + stance.line.x * range,
        y: m.shoulderHeight,
        z: root.z + stance.line.z * range,
      },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

/*
 * The delivery, launch to contact: after another punch's contact, the
 * combination interval less the time already passed since it, never under
 * `SHORTEST`; else the lone delivery scaled by this hand's way to the target
 * over the rear hand's, so a jab is faster than a cross.
 */
function deliver(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPunch.IParams>,
  which: "lead" | "rear",
  reach: IAutoMovieMotionHumanReach.IMeasured,
  stance: IAutoMovieMotionHumanGuard.IStance,
  target: IAutoMovieMotionFrameTarget,
): number {
  const from: IAutoMovieMotionHumanActionContext["entry"]["from"] = context.entry.from;
  if (from !== undefined && from.family === "punch" && from.plan.contact !== undefined) {
    const named: string = from.plan.contact;
    const contact: number =
      from.plan.events.find((event): boolean => event.name === named)?.share ?? from.share;
    const elapsed: number = Math.max(0, (from.share - contact) * from.plan.duration);
    const same: boolean = hand(from.params as IAutoMovieMotionHumanPunch.IParams) === which;
    const interval: number = AutoMovieMotionHumanVariation.quantity(context, {
      range: same ? STRIKING_RANGES.punchSame : STRIKING_RANGES.punchAlternating,
    }).value;
    return Math.max(SHORTEST, interval - elapsed);
  }
  const rear: IAutoMovieMotionHumanReach.IMeasured = AutoMovieMotionHumanReach.measure(context, {
    limb: `${stance.rear}Arm`,
    side: stance.rear,
    target,
    seconds: 0,
    effector: { type: "hand", side: stance.rear, surface: "fist" },
  });
  const lone: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.punchDelivery,
  }).value;
  return rear.distance > 0 ? (lone * reach.distance) / rear.distance : lone;
}

/*
 * The hand's striking surface for a technique.
 */
function surface(
  technique: IAutoMovieMotionHumanPunch.Technique,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanEffector {
  return {
    type: "hand",
    side,
    surface: technique === "palmHeel" ? "palm" : technique === "backfist" ? "handBack" : "fist",
  };
}

/*
 * The elbow at contact for a technique: a hook's forearm level with the elbow
 * out, an uppercut's tucked, a hammerfist's in front, and every extended punch
 * at the place of least strain.
 */
function bend(technique: IAutoMovieMotionHumanPunch.Technique): IAutoMovieMotionHumanReach.IElbow {
  if (technique === "hook") return { type: "forearmLevel" };
  if (technique === "uppercut") return { type: "preset", preset: "tucked" };
  if (technique === "hammerfist") return { type: "preset", preset: "front" };
  return { type: "strain" };
}

/*
 * How the contact is decided: a feint shows its share; a graze or a miss
 * passes the target; a landing on a person stops on the first surface met;
 * any other landing lands where it is aimed.
 */
function outcome(p: IAutoMovieMotionHumanPunch.IParams): IAutoMovieMotionHumanWeapon.IOutcome {
  if (p.feint !== undefined) return { type: "feint", share: p.feint };
  if (p.accuracy === "graze") return { type: "graze" };
  if (p.accuracy === "miss") return { type: "miss", clearance: MISS };
  return p.at.kind === "person" ? { type: "stop" } : { type: "land" };
}

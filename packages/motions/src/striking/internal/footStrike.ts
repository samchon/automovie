import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGuard } from "../../authoring/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanWeapon } from "../../authoring/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { STRIKING_DISCIPLINE } from "./STRIKING_DISCIPLINE";
import { STRIKING_RANGES } from "./STRIKING_RANGES";

/*
 * The foot strikes (`IAutoMovieMotionHumanFootStrike`): the heel or the sole
 * driven onto the target through a chamber and recoiled to the stance
 * (`AutoMovieMotionHumanWeapon.strike`, its wind-up the knee raised before
 * the hips), both gloves at the guard.
 *
 * A side kick turns the body a quarter turn on the support foot's ball so the
 * kicking hip faces the target, a back kick a half turn away, and a spin adds
 * a whole turn first, the support foot pivoting and the kicking leg free
 * (`AutoMovieMotionHumanStep.shuffle`). A jump leaves the floor on a
 * ballistic arc (`AutoMovieMotionHumanFlight`) whose apex is a quarter of the
 * leg, centred on the contact. The extension meets the target at 0.82 of its
 * unit, after its peak speed (Wasik 2011).
 */
export const footStrike: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanFootStrike.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "footStrike",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "footStrike", window: { start: "impact", end: 1 }, blend: 0.12 }],
    }),
    discipline: STRIKING_DISCIPLINE,
    plan: planFootStrike,
  });

/*
 * The share of the extension at which the foot meets the target, after its
 * peak speed (Wasik 2011: a side kick's peak foot speed at 82 % of its
 * extension).
 */
const IMPACT: number = 0.82;

/*
 * A jump's apex as a share of the leg's length (provisional, missing: a
 * measured jumping kick's centre-of-mass rise).
 */
const JUMP: number = 0.25;

/*
 * The body's turn on the support ball before the contact, degrees, for the
 * kicking right leg (mirrored for the left): a side kick's quarter turn, a
 * back kick's half turn, none for the others.
 */
const TURN: Readonly<Record<IAutoMovieMotionHumanFootStrike.Technique, number>> = {
  side: 90,
  back: 180,
  hook: 0,
  crescent: 0,
  axe: 0,
  stomp: 0,
  sweep: 0,
};

type Instant = "spin" | "chamber" | "hop" | "impact" | "land" | "start" | "end" | "launch" | "recovered";

function planFootStrike(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFootStrike.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanFootStrike.IParams = context.params;
  if (p.at.kind === "none")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: p.at.kind,
      reason: "a foot strike lands on something",
      fix: "aim the strike at a person, a prop or a point",
    });
  const stance: IAutoMovieMotionHumanGuard.IStance = AutoMovieMotionHumanGuard.stance(context);
  const kicking: AutoMovieHumanSide = p.leg === "lead" ? stance.lead : stance.rear;
  const support: AutoMovieHumanSide = kicking === "left" ? "right" : "left";
  const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(context, {
    target: p.at,
    facing: "entry",
  });
  const kick: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.kickDelivery,
  }).value;
  const delivery: number =
    p.technique === "side"
      ? AutoMovieMotionHumanVariation.quantity(context, { range: STRIKING_RANGES.footSide }).value
      : kick;
  const recoil: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.kickRecoil,
  }).value;
  // A jump's flight, from the root at take-off back to the same height,
  // centred on the contact.
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] = context.body.measure;
  const flight: IAutoMovieMotionHumanFlight.ISolved | undefined =
    p.jump === true
      ? AutoMovieMotionHumanFlight.solve(context, {
          from: { type: "root" },
          to: { type: "root" },
          apex: JUMP * (m.thigh + m.shank),
        })
      : undefined;
  const half: number = flight === undefined ? 0 : flight.seconds / 2;
  const phases: IAutoMovieMotionHumanPhases<Instant> = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "spin", length: p.spin === true ? kick : 0, event: false },
      { name: "chamber", length: Math.max(0, delivery - half), event: false },
      { name: "hop", length: half, event: false },
      { name: "impact", length: half },
      { name: "land", length: Math.max(0, recoil - half), event: false },
    ],
    names: { start: "launch", end: "recovered" },
  });
  const parts: IAutoMovieMotionHumanAuthoring.IPart[] = [
    AutoMovieMotionHumanGuard.hold(context, { phases, from: "start", to: "end", lead: stance.lead }),
    AutoMovieMotionHumanWeapon.strike(context, {
      phases,
      limb: `${kicking}Leg`,
      effector: {
        type: "foot",
        side: kicking,
        point: p.technique === "crescent" || p.technique === "stomp" || p.technique === "sweep" ? "sole" : "heel",
      },
      target,
      outcome: p.at.kind === "person" && p.technique !== "sweep" ? { type: "stop" } : { type: "land" },
      peak: STRIKING_RANGES.kickPeak,
      from: p.spin === true ? "chamber" : "start",
      at: "impact",
      to: "end",
      impact: IMPACT,
      // The chamber: the knee raised toward a point a thigh's length before
      // the hips, at their height.
      windup: {
        bend: {
          type: "pole",
          target: {
            type: "offset",
            of: { type: "root" },
            transform: { position: { x: 0, y: 0, z: m.thigh }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
        },
      },
    }),
  ];
  // The body turns on the support ball, the kicking leg free.
  const turn: number = (TURN[p.technique] + (p.spin === true ? 360 : 0)) * (kicking === "right" ? 1 : -1);
  if (turn !== 0)
    parts.push(
      AutoMovieMotionHumanStep.shuffle(context, {
        phases,
        travel: { x: 0, y: 0, z: 0 },
        pivot: support,
        free: true,
        turn,
        from: "start",
        to: "impact",
      }),
    );
  if (flight !== undefined)
    parts.push(
      AutoMovieMotionHumanFlight.arc(context, {
        phases,
        from: "hop",
        to: "land",
        velocity: flight.velocity,
      }),
    );
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts,
    decisive: "impact",
  };
}

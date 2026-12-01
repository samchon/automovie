import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanWeapon,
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
 * The close strikes (`IAutoMovieMotionHumanCloseStrike`): an elbow, a spinning
 * elbow or backfist, or a headbutt, out to the target on the punch's delivery
 * and back to the guard over its recovery.
 *
 * An elbow drives the elbow onto the target with the forearm folded behind it
 * (`AutoMovieMotionHumanWeapon.strike`), the trunk turning the striking
 * shoulder forward and a planted turn pivoting the rear foot on its ball. A
 * spin takes one delivery more: the stance turns a whole turn on the lead
 * foot's ball (`AutoMovieMotionHumanStep.shuffle`) while the striking arm
 * keeps its guard, and the arm strikes in the spin's last third. A headbutt
 * takes either side of a partner's neck with both palms by half its delivery
 * and leans the trunk until the head reaches the target, holding the neck
 * through 0.4 of the recovery. The other glove keeps the guard.
 */
export const closeStrike: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCloseStrike.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "closeStrike",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "closeStrike", window: { start: "impact", end: 1 }, blend: 0.12 },
        { target: "punch", window: { start: "impact", end: 1 }, blend: 0.12 },
      ],
    }),
    discipline: STRIKING_DISCIPLINE,
    plan: planCloseStrike,
  });

/*
 * The trunk's turn at contact for the rear arm, degrees toward bringing the
 * striking shoulder forward; the lead arm turns 0.8 of it back (provisional
 * readings of the coached hook and uppercut turns, missing: a measured trunk
 * rotation for each elbow strike).
 */
const TURN: Readonly<Record<IAutoMovieMotionHumanCloseStrike.Technique, number>> = {
  horizontalElbow: 50,
  risingElbow: 30,
  descendingElbow: 20,
  spinningElbow: 0,
  spinningBackfist: 0,
  headbutt: 0,
};

function planCloseStrike(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCloseStrike.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanCloseStrike.IParams = context.params;
  if (p.feint !== undefined && !(p.feint > 0 && p.feint < 1))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "feint",
      value: p.feint,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "", open: "both" },
      reason: `a feint shows ${p.feint} of the delivery`,
      fix: "give a feint share between 0 and 1",
    });
  if (p.at.kind === "none")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: p.at.kind,
      reason: "a close strike lands on something within the forearm's length",
      fix: "aim the strike at a person, a prop or a point",
    });
  const stance: IAutoMovieMotionHumanGuard.IStance = AutoMovieMotionHumanGuard.stance(context);
  const side: AutoMovieHumanSide = p.arm === "lead" ? stance.lead : stance.rear;
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const spinning: boolean = p.technique === "spinningElbow" || p.technique === "spinningBackfist";
  const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(context, {
    target: p.at,
    facing: "entry",
  });
  const delivery: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.punchDelivery,
  }).value;
  const recovery: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.punchRecovery,
  }).value;
  // A spin turns over a whole delivery before the arm's own; a headbutt
  // takes the neck in its delivery's first half; the recovery's first 0.4
  // holds a headbutt's neck.
  const phases: IAutoMovieMotionHumanPhases<
    "turn" | "take" | "drive" | "impact" | "hold" | "start" | "end" | "launch" | "recovered"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "turn", length: spinning ? (4 / 3) * delivery : 0, event: false },
      { name: "take", length: spinning ? 0 : delivery / 2, event: false },
      { name: "drive", length: spinning ? (2 / 3) * delivery : delivery / 2, event: false },
      { name: "impact", length: 0.4 * recovery },
      { name: "hold", length: 0.6 * recovery, event: false },
    ],
    names: { start: "launch", end: "recovered" },
  });
  const parts: IAutoMovieMotionHumanAuthoring.IPart[] = [];
  if (p.technique === "headbutt") parts.push(...headbutt(context, p, phases, target));
  else {
    parts.push(
      AutoMovieMotionHumanGuard.hold(context, {
        phases,
        from: "start",
        to: "end",
        lead: stance.lead,
        sides: [other],
      }),
      AutoMovieMotionHumanWeapon.strike(context, {
        phases,
        limb: `${side}Arm`,
        effector:
          p.technique === "spinningBackfist"
            ? { type: "hand", side, surface: "handBack" }
            : { type: "elbow", side },
        target,
        outcome: outcome(p),
        peak: STRIKING_RANGES.punchPeak,
        from: spinning ? "drive" : "start",
        at: "impact",
        to: "end",
        bend:
          p.technique === "spinningBackfist"
            ? { type: "strain" }
            : { type: "preset", preset: "folded" },
      }),
    );
    if (spinning)
      parts.push(
        AutoMovieMotionHumanGuard.hold(context, {
          phases,
          from: "start",
          to: "drive",
          lead: stance.lead,
          sides: [side],
        }),
        AutoMovieMotionHumanStep.shuffle(context, {
          phases,
          travel: { x: 0, y: 0, z: 0 },
          pivot: stance.lead,
          turn: stance.rear === "left" ? 360 : -360,
          from: "start",
          to: "impact",
        }),
      );
    const turn: number = TURN[p.technique] * (side === stance.rear ? 1 : -0.8);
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
  }
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts,
    decisive: "impact",
  };
}

/*
 * A headbutt: the forehead driven onto the target by the trunk's hinge about
 * the hips from `drive` to `impact` and back by the end
 * (`AutoMovieMotionHumanWeapon.strike`); with a person target, both palms on
 * either side of the partner's neck by `drive`, held through `hold`.
 */
function headbutt(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCloseStrike.IParams>,
  p: IAutoMovieMotionHumanCloseStrike.IParams,
  phases: IAutoMovieMotionHumanPhases<
    "turn" | "take" | "drive" | "impact" | "hold" | "start" | "end" | "launch" | "recovered"
  >,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanAuthoring.IPart[] {
  const parts: IAutoMovieMotionHumanAuthoring.IPart[] = [
    AutoMovieMotionHumanWeapon.strike(context, {
      phases,
      effector: { type: "head", point: "forehead" },
      target,
      outcome: p.feint !== undefined ? { type: "feint", share: p.feint } : { type: "land" },
      peak: STRIKING_RANGES.punchPeak,
      from: "drive",
      at: "impact",
      to: "end",
    }),
  ];
  if (p.at.kind !== "person") return parts;
  const subject: string = p.at.subject;
  for (const side of ["left", "right"] as const) {
    const neck: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(context, {
      target: { kind: "person", subject, region: side === "left" ? "neckRight" : "neckLeft" },
    });
    const stages: IAutoMovieMotionHumanReach.IStage<
      "turn" | "take" | "drive" | "impact" | "hold" | "start" | "end" | "launch" | "recovered"
    >[] = [
      {
        type: "goal",
        goal: { effector: { type: "hand", side, surface: "palm" }, target: neck, align: "contact", track: "live" },
        at: "drive",
        until: "hold",
      },
    ];
    parts.push(AutoMovieMotionHumanReach.arm(context, { phases, side, stages, from: "start", back: "end" }));
  }
  return parts;
}

/*
 * How the contact is decided: a feint shows its share; a landing on a person
 * stops on the first surface met; any other lands where it is aimed.
 */
function outcome(p: IAutoMovieMotionHumanCloseStrike.IParams): IAutoMovieMotionHumanWeapon.IOutcome {
  if (p.feint !== undefined) return { type: "feint", share: p.feint };
  return p.at.kind === "person" ? { type: "stop" } : { type: "land" };
}

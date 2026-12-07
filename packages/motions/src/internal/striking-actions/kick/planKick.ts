import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanWeapon,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../../authoring/AutoMovieMotionHumanAuthoring";
import {
  AutoMovieMotionHumanBase,
} from "../../../authoring/AutoMovieMotionHumanBase";
import {
  AutoMovieMotionHumanFrame,
} from "../../../authoring/AutoMovieMotionHumanFrame";
import {
  AutoMovieMotionHumanGuard,
} from "../../../authoring/AutoMovieMotionHumanGuard";
import {
  AutoMovieMotionHumanPhases,
} from "../../../authoring/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanVariation,
} from "../../../authoring/AutoMovieMotionHumanVariation";
import {
  AutoMovieMotionHumanWeapon,
} from "../../../authoring/AutoMovieMotionHumanWeapon";
import {
  AutoMovieMotionHumanRefusal,
} from "../../../law/AutoMovieMotionHumanRefusal";
import { STRIKING_RANGES } from "../STRIKING_RANGES";
import { CHAMBER } from "./CHAMBER";
import { INTERRUPTS } from "./INTERRUPTS";
import { PUSH } from "./PUSH";
import { SHIN } from "./SHIN";
import { deliver } from "./deliver";

export function planKick(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKick.IParams>,
): Parameters<typeof AutoMovieMotionHumanAuthoring.prepare>[1] {
  const p: IAutoMovieMotionHumanKick.IParams = context.params;
  if (p.feint !== undefined && (p.feint <= 0 || p.feint > CHAMBER))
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
  const parts: IAutoMovieMotionHumanPreparedPart[] = [
    AutoMovieMotionHumanGuard.hold(context, {
      phases,
      start: "start",
      end: "end",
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
      start: "start",
      time: "impact",
      end: "end",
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
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  return {
    phases,
    base,
    parts,
    decisive: "impact",
    interrupts: INTERRUPTS,
  };
}

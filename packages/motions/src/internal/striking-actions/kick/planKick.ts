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
  AutoMovieMotionHumanFoot,
} from "../../../authoring/AutoMovieMotionHumanFoot";
import {
  AutoMovieMotionHumanFrame,
} from "../../../authoring/AutoMovieMotionHumanFrame";
import {
  AutoMovieMotionHumanGuard,
} from "../../../authoring/AutoMovieMotionHumanGuard";
import {
  AutoMovieMotionHumanLimits,
} from "../../../authoring/AutoMovieMotionHumanLimits";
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
import { STRIKING_MISS } from "../STRIKING_MISS";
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
  const stance: IAutoMovieMotionHumanGuard.IStance =
    AutoMovieMotionHumanGuard.stance(context);
  const round: boolean = p.technique === "round";
  const which: "lead" | "rear" = p.leg ?? (round ? "rear" : "lead");
  const side: AutoMovieHumanSide = which === "lead" ? stance.lead : stance.rear;
  // A kick at nobody drives to a virtual opponent at the leg's range.
  const target: IAutoMovieMotionFrameTarget =
    p.at.kind === "none"
      ? AutoMovieMotionHumanGuard.opponent(context, { at: p.at, limb: "leg" })
      : AutoMovieMotionHumanFrame.of(context, {
          target: p.at,
          facing: "entry",
        });
  const delivery: number = deliver(context);
  const recoil: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.kickRecoil,
  }).value;
  const phases: IAutoMovieMotionHumanPhases<
    "lift" | "chamber" | "impact" | "start" | "end" | "launch" | "recovered"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    ...(p.manner === undefined ? {} : { manner: p.manner }),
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
      : p.at.kind === "none"
        ? { type: "extend" }
        : p.accuracy === "graze"
          ? { type: "graze" }
          : p.accuracy === "miss"
            ? { type: "miss", clearance: STRIKING_MISS }
            : p.at.kind === "person"
              ? { type: "stop" }
              : { type: "land" };
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  // The round kick's support foot turns outward on its ball, its heel
  // raised, as the hips open to the kick, and returns with the recoil; a
  // feint shows the chamber alone and keeps the foot flat. The turn is a
  // share of the support hip's outward rotation, so no draw passes it. The
  // strike is fitted on the body the pivot carries.
  const support: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const outward: number =
    AutoMovieMotionHumanLimits.of(context).joints[
      support === "left" ? "leftUpperLeg" : "rightUpperLeg"
    ]?.twist?.maximum ?? 0;
  const pivot: readonly IAutoMovieMotionHumanPreparedPart[] =
    round && p.feint === undefined && outward > 0
      ? [
          AutoMovieMotionHumanFoot.pivot(context, {
            phases,
            side: support,
            point: "ball",
            yaw:
              outward *
              AutoMovieMotionHumanVariation.quantity(context, {
                range: STRIKING_RANGES.kickPivot,
              }).value,
            heel: AutoMovieMotionHumanVariation.quantity(context, {
              range: STRIKING_RANGES.kickHeel,
            }).value,
            start: "start",
            end: "impact",
            back: "end",
          }),
        ]
      : [];
  const over: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base, ...pivot]);
  const parts: IAutoMovieMotionHumanPreparedPart[] = [
    ...pivot,
    AutoMovieMotionHumanGuard.hold(over, {
      phases,
      start: "start",
      end: "end",
      lead: stance.lead,
    }),
    AutoMovieMotionHumanWeapon.strike(over, {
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
      ...(typeof p.accuracy === "object"
        ? { aim: { x: p.accuracy.x, z: p.accuracy.z } }
        : {}),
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
  return {
    phases,
    base,
    parts,
    decisive: "impact",
    interrupts: INTERRUPTS,
  };
}

import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanFoot,
} from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import {
  AutoMovieMotionHumanGuard,
} from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import {
  AutoMovieMotionHumanWeapon,
} from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import {
  AutoMovieMotionHumanBase,
} from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import {
  AutoMovieMotionHumanAuthoring,
} from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import {
  AutoMovieMotionHumanFrame,
} from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import {
  AutoMovieMotionHumanLimits,
} from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanLimits";
import {
  AutoMovieMotionHumanPhases,
} from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanVariation,
} from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import { prepareHumanFrame } from "../../reference-frames/prepareHumanFrame";
import { STRIKING_RANGES } from "../STRIKING_RANGES";
import { readStrikeParams } from "../readStrikeParams";
import { strikeAccuracy } from "../strikeAccuracy";
import { CHAMBER } from "./CHAMBER";
import { INTERRUPTS } from "./INTERRUPTS";
import { PUSH } from "./PUSH";
import { SHIN } from "./SHIN";
import { chambered } from "./chambered";
import { deliver } from "./deliver";

export function planKick(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKick.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanAuthoring.IPrepareResult, IAutoMovieMotionError, null> {
  const p: IAutoMovieMotionHumanKick.IParams = context.params;
  if (p.feint !== undefined && (p.feint <= 0 || p.feint > CHAMBER))
    return humanValidationFailure(context, [{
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
    }]);
  const stance: IAutoMovieMotionHumanGuard.IStance =
    AutoMovieMotionHumanGuard.stance(context);
  const round: boolean = p.technique === "round";
  // A redirect drives on with the leg its interrupted kick lifted and keeps
  // the guard that kick led with: its entry ankles, one of them chambered,
  // read no stance.
  const source: Partial<IAutoMovieMotionHumanKick.IParams> | undefined =
    context.entry.from?.family === "kick"
      ? readStrikeParams(context.entry.from)
      : undefined;
  const lifted: AutoMovieHumanSide | undefined =
    source === undefined ? undefined : chambered(context);
  const lifting: "lead" | "rear" =
    source?.leg ?? (source?.technique === "round" ? "rear" : "lead");
  if (lifted !== undefined && p.leg !== undefined && p.leg !== lifting)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "leg",
      value: p.leg,
      reason: `a redirected kick drives on with the ${lifting} leg its interrupted kick lifted`,
      fix: `kick with the ${lifting} leg, or let the interrupted kick land first`,
    }]);
  const which: "lead" | "rear" =
    lifted !== undefined ? lifting : (p.leg ?? (round ? "rear" : "lead"));
  const side: AutoMovieHumanSide =
    lifted ?? (which === "lead" ? stance.lead : stance.rear);
  const support: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const lead: AutoMovieHumanSide =
    lifted === undefined ? stance.lead : which === "lead" ? side : support;
  // A kick at nobody drives to a virtual opponent at the leg's range.
  const target: ReturnType<typeof AutoMovieMotionHumanFrame.of> =
    p.at.kind === "none"
      ? {
          success: true,
          value: AutoMovieMotionHumanGuard.opponent(context, {
            at: p.at,
            limb: "leg",
          }),
        }
      : AutoMovieMotionHumanFrame.of(context, { target: p.at, facing: "entry" });
  if (!target.success) return target;
  const delivery: number = deliver(context);
  const recoil: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.kickRecoil,
  }).value;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"lift" | "chamber" | "impact", "launch" | "recovered">> =
    AutoMovieMotionHumanPhases.sequenceResult<"lift" | "chamber" | "impact", "launch" | "recovered">(
      context,
      {
        ...(p.manner === undefined ? {} : { manner: p.manner }),
        phases: [
          { name: "lift", length: CHAMBER * delivery, event: false },
          { name: "chamber", length: (1 - CHAMBER) * delivery },
          { name: "impact", length: recoil },
        ],
        names: { start: "launch", end: "recovered" },
      },
    );
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"lift" | "chamber" | "impact" | "start" | "end" | "launch" | "recovered"> =
    clock.value;
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  const knee: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    context.body.rest[
      side === "left" ? AutoMovieCoreBoneIndex.leftUpperLeg : AutoMovieCoreBoneIndex.rightUpperLeg
    ]!,
    { x: 0, y: 0, z: m.thigh },
  );
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  // The round kick's support foot turns outward on its ball, its heel
  // raised, as the hips open to the kick, and returns with the recoil; a
  // feint shows the chamber alone and keeps the foot flat. The turn is a
  // share of the support hip's outward rotation, so no draw passes it. A
  // redirect's support, entered turned on its ball by the interrupted kick,
  // keeps that turn. The strike is fitted on the body the pivot carries.
  const outward: number =
    AutoMovieMotionHumanLimits.of(context).joints[
      support === "left" ? "leftUpperLeg" : "rightUpperLeg"
    ]?.twist?.maximum ?? 0;
  const pivot: ReturnType<typeof AutoMovieMotionHumanFoot.pivot> | undefined =
    round &&
    p.feint === undefined &&
    outward > 0 &&
    (lifted === undefined || context.entry.feet[support].planted)
      ? AutoMovieMotionHumanFoot.pivot(context, {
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
        })
      : undefined;
  if (pivot !== undefined && !pivot.success)
    return { success: true, value: { phases, base, parts: [pivot], family: "kick" } };
  // This planner owns the entered base and its world-space support pivot.
  // A caller with a prescribed lower layer keeps that layer unchanged.
  const over: IAutoMovieMotionHumanActionContext & { automaticLegBase?: AutoMovieHumanSide } = {
    ...AutoMovieMotionHumanAuthoring.over(
      context,
      pivot === undefined ? [base] : [base, pivot.value],
    ),
    ...(round && pivot !== undefined && !context.beneath?.length && context.carrier === undefined
      ? { automaticLegBase: side }
      : {}),
  };
  const footPart: "leftFoot" | "rightFoot" =
    side === "left" ? "leftFoot" : "rightFoot";
  const replantSupport = context.entry.supports.find(
    (entry): boolean => entry.part === footPart,
  )?.support ?? { kind: "ground" as const };
  const replant: IAutoMovieMotionHumanPreparedPart | undefined =
    context.entry.feet[side].planted
      ? prepareHumanPart({
          contacts: [
            {
              part: footPart,
              kind: "plant",
              start: 1,
              end: 1,
              support: replantSupport,
            },
          ],
        })
      : undefined;
  // A push kick presses the ball of the foot into the target with toes
  // upright: when opposing contact would point the foot's +Z toes downward,
  // flip the target's tangent 180 degrees about its outward +Y normal.
  let pushTarget = target.value;
  if (!round) {
    const sample = prepareHumanFrame(over, target.value)().at(
      phases.time("impact"),
    );
    if (
      sample.success &&
      AutoMovieCoreQuaternion.rotateVector(sample.value.rotation, {
        x: 0,
        y: 0,
        z: -1,
      }).y < 0
    )
      pushTarget = {
        type: "offset",
        of: target.value,
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 1, z: 0, w: 0 },
        },
      };
  }
  const parts: IAutoMovieMotionHumanAuthoring.IPrepareResult["parts"] = [
    ...(pivot === undefined ? [] : [pivot]),
    ...(replant === undefined ? [] : [replant]),
    AutoMovieMotionHumanGuard.hold(over, {
      phases,
      start: "start",
      end: "end",
      lead,
    }),
    AutoMovieMotionHumanWeapon.strike(over, {
      phases,
      limb: `${side}Leg`,
      effector: round
        ? { type: "shin", side, at: SHIN }
        : { type: "foot", side, point: "ball" },
      target: pushTarget,
      ...strikeAccuracy(p),
      peak: STRIKING_RANGES.kickPeak,
      start: "start",
      time: "impact",
      end: "end",
      ...(round
        ? {}
        : {
            impact: PUSH,
            // Keep the pushing knee above the kicking line through impact
            // instead of defaulting the pole to the standing lower-leg height.
            bend: {
              type: "pole",
              target: {
                type: "offset",
                of: { type: "root" },
                transform: {
                  position: { ...knee, y: knee.y + m.thigh },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
              },
            },
          }),
      // The chamber: the knee raised toward a point a thigh's length before
      // its own hip joint, at that joint's height, so the knee rises over the
      // kicking leg's line instead of the body's middle. The root is the rig
      // origin on the floor, so the joint's rest place over it lifts the point.
      windup: {
        // Fold the shank vertically beneath the raised knee. A pole alone
        // leaves the ankle on the backward extension of the strike line,
        // which can run past the hip's reach on a high or oblique target.
        target: {
          type: "offset",
          of: { type: "root" },
          transform: {
              position: { ...knee, y: knee.y - (round ? SHIN : 1) * m.shank },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        bend: {
          type: "pole",
          target: {
            type: "offset",
            of: { type: "root" },
            transform: {
              position: knee,
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        },
      },
    }),
  ];
  const value: IAutoMovieMotionHumanAuthoring.IPrepareResult = {
    phases,
    base,
    parts,
    decisive: "impact",
    interrupts: INTERRUPTS,
    family: "kick",
  };
  return { success: true, value };
}

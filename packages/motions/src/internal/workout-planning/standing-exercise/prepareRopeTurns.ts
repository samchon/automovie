import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanConditioning,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFoot } from "../../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareHumanCurve } from "../../prepared-tracks/prepareHumanCurve";
import { SIDES } from "../../reference-frames/SIDES";
import { UP } from "../../reference-frames/UP";
import { standingWorkoutUpright } from "../standing-workout/standingWorkoutUpright";
import { standingExerciseFeet } from "./standingExerciseFeet";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../../human-refusal-diagnostics/HumanMotionBound";
import { prepareHumanSupportedAction } from "../../base/prepareHumanSupportedAction";

/** Synchronize the cable's measured underpass and the simultaneous-foot ballistic hop. */
export function prepareRopeTurns(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConditioning.IRope>,
): ReturnType<typeof prepareHumanSupportedAction> {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  for (const side of SIDES) AutoMovieMotionHumanEntry.free(context, { side, axis: "rope" });
  const { count, period, flight, enter, prop, rotation, leftGrip, rightGrip, cord } = context.params;
  const { integer, above } = HumanMotionBound;
  const reps: number[] = Array.from({ length: integer("count", count) }, (_, index: number): number => index + 1);
  above("flight", flight, 0, "s");
  above("period", period, flight, "s");
  above("enter", enter, 0, "s");
  const rope = context.prop(prop);
  const crank: IAutoMovieAffordance | undefined = rope.prop.affordances?.find(({ id }) => id === rotation);
  const rest: IAutoMovieAffordance | undefined = rope.prop.affordances?.find(({ id }) => id === cord);
  if (rope.prop.fixed !== true || crank?.kind !== "crank" || crank.radius === undefined || rest?.rides !== rotation)
    throw createHumanMotionAbort({
      kind: "affordance", axis: "rope", value: prop,
      reason: "the cable must turn on a fixed handle axle and declare the crown riding that axle",
      fix: "stage the swing profile of a rope with both grips on its axis",
    });
  const frame = (site: string) => AutoMovieMotionHumanFrame.prepareAt(context, { target: { type: "site", entity: prop, site } })(0);
  const axle = frame(rotation);
  const crown = frame(cord);
  const axis = AutoMovieEngineQuaternion.rotateVector(axle.rotation, UP);
  const relative = AutoMovieEngineVector3.subtract(crown.position, axle.position);
  const lower = AutoMovieEngineVector3.add(
    axle.position,
    AutoMovieEngineQuaternion.rotateVector(AutoMovieEngineQuaternion.prepareAxisAngle(axis)(180), relative),
  );
  const floor: number = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: AutoMovieMotionHumanFoot.entryContact(context, "left", "ball").target,
  })(0).position.y;
  const lift: number = AutoMovieEngineGravity.STANDARD * flight ** 2 / 8;
  const radius: number = AutoMovieEngineVector3.length(relative) - crank.radius;
  const footClearance: number = lower.y - floor;
  if (Math.abs(axis.y) > AutoMovieEngineFilmTolerance.SITE || radius <= 0 ||
      crown.position.y < floor + context.body.measure.stature ||
      footClearance < 0 || footClearance + 2 * radius > lift)
    throw createHumanMotionAbort({
      kind: "reach", axis: "rope", value: footClearance,
      reason: "the cable cannot clear the floor, feet and head at these staged heights",
      fix: "level the axle and size its visible arch to the cast and hop",
    });
  const ground: number = (period - flight) / 4;
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "takeHandles", length: enter, fixed: true },
      ...reps.flatMap((n: number): IAutoMovieMotionHumanPhases.IPhase[] => [
        { name: `turn${n}`, length: ground, fixed: true },
        { name: `dip${n}`, length: ground, fixed: true },
        { name: `takeoff${n}`, length: flight / 2, fixed: true },
        { name: `ropeUnder${n}`, length: flight / 2, fixed: true },
        { name: `landed${n}`, length: ground, fixed: true },
        { name: `absorbed${n}`, length: ground, fixed: true },
      ]),
      { name: "release", length: enter, fixed: true },
    ],
  });
  const depth: number = AutoMovieEngineGravity.STANDARD * flight * ground / 4;
  const bend: number = 2 * Math.acos(1 - depth / (context.body.measure.thigh + context.body.measure.shank)) * 180 / Math.PI;
  const tall = standingWorkoutUpright(context.entry.posture.joints);
  const low = standingWorkoutUpright({
    ...tall.joints,
    leftUpperLeg: [bend / 2, 0, 0], leftLowerLeg: [bend, 0, 0], leftFoot: [bend / 2, 0, 0],
    rightUpperLeg: [bend / 2, 0, 0], rightLowerLeg: [bend, 0, 0], rightFoot: [bend / 2, 0, 0],
  });
  const contacts = SIDES.flatMap((side: AutoMovieHumanSide) => standingExerciseFeet(
    context, side, reps.map((n: number) => ({ leave: `takeoff${n}`, time: `landed${n}` })), "ball",
  ));
  return prepareHumanSupportedAction(
    context,
    phases,
    AutoMovieMotionHumanBase.support(context, {
      phases, contacts, ends: "standing", balance: "free",
      keys: reps.flatMap((n: number): IAutoMovieMotionHumanBase.ISupportKey<string>[] => [
        { time: `turn${n}`, posture: tall },
        { time: `dip${n}`, posture: low },
        { time: `takeoff${n}`, posture: tall },
        { time: `landed${n}`, posture: tall },
        { time: `absorbed${n}`, posture: low },
        ...(n === count ? [{ time: "release", posture: tall }] : []),
      ]),
      flights: reps.map((n: number) => ({ start: `takeoff${n}`, end: `landed${n}` })),
    }),
    (base) => {
      const under: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [base]);
      const initial: number = rope.state?.(context.offset)?.[rotation] ?? 0;
      const keys: AutoMovieEngineMotionKeyCurve.IKey[] = [
        { type: "stop", time: 0, value: initial },
        { type: "stop", time: enter, value: initial },
        ...reps.flatMap((n: number): AutoMovieEngineMotionKeyCurve.IKey[] => [
          { type: "pass", time: phases.time(`ropeUnder${n}`), value: initial + 360 * (n - 0.5) },
          {
            type: n === count ? "stop" : "pass",
            time: phases.time(n === count ? "release" : `turn${n + 1}`),
            value: initial + 360 * n,
          },
        ]),
      ];
      return AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases, base,
        parts: [
          ...SIDES.map((side: AutoMovieHumanSide) => AutoMovieMotionHumanGrip.on(under, {
            phases, side, time: "turn1", release: "release",
            target: { type: "site", entity: prop, site: side === "left" ? leftGrip : rightGrip },
          })),
          prepareHumanPart({ drives: [{
            prop, articulation: rotation, travel: prepareHumanCurve({ type: "scalar", keys }),
          }] }),
        ],
        decisive: `ropeUnder${count}`,
      });
    },
  );
}

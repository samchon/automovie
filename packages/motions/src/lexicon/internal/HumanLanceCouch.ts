import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanLanceCouch,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { resolveHumanTrunk } from "../../compose/internal/resolveHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { StrikingHeld } from "../../striking/internal/StrikingHeld";
import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import {
  HumanLanceCouchCarriage,
  prepareHumanLanceCouchCarriage,
} from "./HumanLanceCouchCarriage";
import {
  HumanLanceCouchClear,
  prepareHumanLanceCouchClear,
} from "./HumanLanceCouchClear";
import { HumanLanceCouchData } from "./HumanLanceCouchData";
import { HumanLanceCouchHanging } from "./HumanLanceCouchHanging";
import { HumanLanceCouchPick } from "./HumanLanceCouchPick";
import { HumanMountedFrame } from "./HumanMountedFrame";
import { HumanMountedPresentation } from "./HumanMountedPresentation";
import { HumanUnseatPose } from "./HumanUnseatPose";

/*
 * A lance couched and lowered to a skill-at-arms target from the saddle
 * (`IAutoMovieMotionHumanLanceCouch`): carried on the seat contact, the right
 * hand holds the lance by its grip with the upper arm out and down from the
 * shoulder, the shaft along the travel at the grasp's angle to the forearm, and
 * the left holds both reins at their middle. The strike is the first frame at
 * which a carriage lays the lance's point on the target's own point, read in
 * the moving seat frame: the grip one lance length from the target within the
 * arm's reach, the forearm at the grasp's angle to the shaft; over `lower`
 * seconds before it the hand comes down to that carriage and the shaft onto the
 * line to the target by a minimum-jerk path between two carriages laid from the
 * arm's own line (the hand continuing the forearm, the shaft at the grasp's
 * angle to it, the elbow one upper arm from the shoulder), the point meets the
 * target at the strike, the target is set on the lance's point from then, and
 * over `lower` seconds after it the lance comes back to the couch. Register
 * `HumanLanceCouch` to use it.
 */
export const HumanLanceCouch: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLanceCouch> =
  {
    name: "lanceCouch",
    interrupts: {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    plan: planHumanLanceCouch,
  };

/*
 * Admit the act, find the strike, lay the stations, then sample.
 */
function planHumanLanceCouch(
  context: Context,
): IAutoMovieMotionHumanActionPlan {
  const params: IAutoMovieMotionHumanLanceCouch = context.params;
  const entered: IAutoMovieMotionHumanBase = context.entry.base;
  if (entered.kind !== "seated")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: entered.kind,
      feasible: { kind: "alternatives", values: ["ride", "mounted"] },
      reason: `a lance is couched from the saddle, and the performer is ${entered.kind}`,
      fix: "ride the horse first",
    });
  AutoMovieMotionHumanRefusal.Bound.above("duration", params.duration, 0, "s");
  AutoMovieMotionHumanRefusal.Bound.above("lower", params.lower, 0, "s");
  const support: IAutoMovieMotionHumanPropReader = context.prop(params.on);
  const target: IAutoMovieMotionHumanPropReader = context.prop(
    params.target.prop,
  );
  const carrier: HumanMountedFrame.Reader = HumanMountedFrame(
    support,
    params.on,
    params.frame ?? "seat",
  );
  const local: IAutoMovieMotionHumanPosture = HumanMountedFrame.move(
    context.entry.posture,
    carrier(context.offset),
    HumanMountedFrame.LOCAL,
  );
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool = StrikingHeld.of(
    context,
    "right",
    params.prop,
    // A round shaft has no edge: the lance rolls freely about its axis in the hand.
    { tip: "tip" },
  );
  const goal = StrikingHeld.prepareGoal(context, tool, tool.length);
  const m = context.body.measure;
  // The hand's own line and reach to the grip socket, from the body's hand placed with no turn at the origin.
  const wrist: IAutoMovieVector3 = HumanHand.place(
    context.body,
    "right",
    "grip",
    { x: 0, y: 0, z: 0 },
    AutoMovieEngineQuaternion.identity(),
    "relaxed",
  ).point;
  const arm: HumanLanceCouchCarriage.IArm = {
    upperArm: m.upperArm,
    fore: m.forearm + AutoMovieEngineVector3.length(wrist),
    line: AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.scale(wrist, -1),
    ),
  };

  // The stations in the seat frame, from the seated root.
  // The right shoulder where the seated body actually holds it, in the seat frame.
  const shoulder: IAutoMovieVector3 = resolveHumanTrunk(context.body, local)[
    AutoMovieEngineBoneIndex.rightUpperArm
  ]!.worldPosition;
  const level: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    HumanLanceCouchData.LEVEL,
  );
  // The hand the rider enters with, in the seat frame: the carry turns from it as little as it can.
  const holding: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(carrier(context.offset).rotation),
    poseBones(context.body, context.entry.pose, ["rightHand"])[
      AutoMovieEngineBoneIndex.rightHand
    ]!.worldRotation,
  );
  // The horse's body the carriages keep clear of: its rest shapes, the seat contact's point in its model.
  const seatContact: IAutoMovieAffordance | undefined =
    support.prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === (params.frame ?? "seat"),
    );
  const horse: HumanLanceCouchClear.IHorseBody = {
    shapes: support.prop.shapes ?? [],
    seat: seatContact?.frame.translation ?? { x: 0, y: 0, z: 0 },
  };
  // A carriage the arm's own fit holds within the stroke's bound, judged on the seated body in the seat frame.
  function reaches(laid: HumanLanceCouchCarriage.ICarriage): number {
    return StrikingRoll.miss(context, tool, laid.hand, tool.length, local);
  }
  const carried: HumanLanceCouchCarriage.ICarriage = HumanLanceCouchHanging(
    arm,
    shoulder,
    tool,
    level,
    holding,
    horse,
    reaches,
  );

  // The target's point in the seat frame at an act second.
  function seen(t: number): IAutoMovieVector3 {
    const time: number = context.offset + t;
    const seat: IAutoMovieRigidTransform = carrier(time);
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(seat.rotation),
      AutoMovieEngineVector3.subtract(
        HumanMountedFrame.contact(target, params.target.point, time),
        seat.position,
      ),
    );
  }
  const armReach: number = arm.upperArm + arm.fore;
  const striking: (
    target: IAutoMovieVector3,
  ) => HumanLanceCouchCarriage.ICarriage | undefined = prepareStriking(
    arm,
    shoulder,
    tool,
    carried.hand.rotation,
    horse,
    reaches,
  );
  // A carriage that lays the point on the target at an act second, if any.
  function at(t: number): HumanLanceCouchCarriage.ICarriage | undefined {
    return striking(seen(t));
  }

  // The strike: the first frame at which a carriage lays the point on the target.
  let strike: number | undefined;
  let lowering: HumanLanceCouchCarriage.ICarriage | undefined;
  let nearest: number = Infinity;
  let closest: number = 0;
  for (
    let t: number = 0;
    t <= params.duration;
    t += HumanLanceCouchData.FRAME
  ) {
    const apart: number =
      AutoMovieEngineVector3.distance(seen(t), shoulder) -
      (tool.length + armReach);
    if (apart < nearest) {
      nearest = apart;
      closest = t;
    }
    if (apart > 0) continue;
    const found: HumanLanceCouchCarriage.ICarriage | undefined = at(t);
    if (found === undefined) continue;
    strike = t;
    lowering = found;
    break;
  }
  if (strike === undefined || lowering === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: nearest + tool.length + armReach,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: tool.length + armReach,
        unit: "m",
      },
      reason: `between film seconds ${context.offset.toFixed(2)} and ${(context.offset + params.duration).toFixed(2)} no carriage of the lance lays its point on ${params.target.prop}'s ${params.target.point}: it comes no nearer than ${(nearest + tool.length + armReach).toFixed(2)} m from the shoulder, at ${(context.offset + closest).toFixed(2)} s, against the arm's and the lance's ${(tool.length + armReach).toFixed(2)} m`,
      fix: "ride the horse's line past the target within the lance's reach, or lengthen the act",
    });
  if (strike < params.lower)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "lower",
      value: params.lower,
      feasible: { kind: "range", minimum: 0, maximum: strike, unit: "s" },
      reason: `the strike comes ${strike.toFixed(2)} s into the act, before the point can come down in ${params.lower} s`,
      fix: "begin the act earlier or lower faster",
    });
  const struck: IAutoMovieVector3 = seen(strike);
  const landed: HumanLanceCouchCarriage.ICarriage = lowering;
  HumanMountedPresentation.turn(
    HumanMountedPresentation.bearing(0, local.root, struck),
    0,
    "right",
    "target",
  );
  // The two carriages, laid once in the seat frame from the arm's own line: the carry along `level`, the strike on the line to the target exactly, so the point meets it.

  const duration: number = params.duration;
  const shapes: NonNullable<IAutoMovieMotionHumanPropReader["prop"]["shapes"]> =
    support.prop.shapes ?? [];
  function ease(t: number, start: number): number {
    return AutoMovieEngineMotionSampling.minimumJerkShare(
      Math.min(1, Math.max(0, (t - start) / params.lower)),
    );
  }
  const windows: IAutoMovieMotionHumanContactWindow[] = [
    ...StrikingHeld.grips(tool),
    {
      part: "leftHand",
      kind: "grip",
      start: 0,
      end: 1,
      support: { kind: "prop", subject: params.on },
    },
  ];
  const goals: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events: [
      { name: "lowering", ratio: (strike - params.lower) / duration },
      { name: "strike", ratio: strike / duration },
      {
        name: "raised",
        ratio: Math.min(1, (strike + params.lower) / duration),
      },
    ],
    contact: "strike",
    contacts: windows,
    base: entered,
    holds: StrikingHeld.holds(context, tool),
    mounts: [
      {
        prop: params.target.prop,
        onto: params.prop,
        point: "tip",
        start: strike / duration,
      },
    ],
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.max(0, Math.min(duration, t));
      const time: number = context.offset + clamped;
      // Down onto the target's line before the strike, back to the couch after it.
      const down: number =
        clamped < strike
          ? ease(clamped, strike - params.lower)
          : 1 - ease(clamped, strike);
      const now: IAutoMovieRigidTransform = carrier(time);
      function toWorld(p: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieEngineVector3.add(
          now.position,
          AutoMovieEngineQuaternion.rotateVector(now.rotation, p),
        );
      }
      const shown: IAutoMovieMotionHumanPosture = HumanMountedFrame.move(
        local,
        HumanMountedFrame.LOCAL,
        now,
      );
      // Eased between the two carriages in the seat frame, then carried into the world.
      const frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
        point: toWorld(
          AutoMovieEngineVector3.lerp(
            carried.hand.point,
            landed.hand.point,
            down,
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
          now.rotation,
          AutoMovieEngineQuaternion.slerp(
            carried.hand.rotation,
            landed.hand.rotation,
            down,
          ),
        ),
      };
      // The lance arm keeps clear of the horse's own body, its shapes carried on its frame at this second, so a couch through the horse refuses naming its part.
      const placed: IAutoMovieRigidTransform = support.frame(time);
      const horse: IAutoMovieMotionHumanColliders.IExternal[] = shapes.map(
        (
          shape: IAutoMovieMotionHumanColliders.IExternal["shapes"][number],
        ): IAutoMovieMotionHumanColliders.IExternal => ({
          subject: params.on,
          part: shape.id,
          pose: placed,
          shapes: [shape],
        }),
      );
      shown.limbs = {
        ...shown.limbs,
        rightArm: {
          ...goal(
            frame,
            toWorld(
              AutoMovieEngineVector3.lerp(carried.elbow, landed.elbow, down),
            ),
          ),
          clearExternal: horse,
        },
      };
      // The bridle hand: both reins at their middle.
      const reins: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
        HumanMountedFrame.contact(support, "leftRein", time),
        HumanMountedFrame.contact(support, "rightRein", time),
        0.5,
      );
      return HumanUnseatPose.reach(shown, "left", reins, 1);
    },
  };

  // Both arms are laid as planned trajectories on these goals, so no instant refits them afresh: the lance arm clear of the horse's body, then the bridle arm on its own, whose hand holds the reins over the horse's tack.
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: 0,
    ready: Math.min(HumanLanceCouchData.REACH, duration),
    relax: duration,
    end: duration,
  };
  return trajectoryArmGoal({
    context,
    plan: trajectoryArmGoal({
      context,
      plan: goals,
      side: "right",
      span,
    }),
    side: "left",
    span,
  });
}

/*
 * And above and below the target's level, in degrees.
 */
const UPDOWN: number = 10;

/*
 * A carriage that lays the lance's point on a target, if any: the grip one
 * lance length from the target, within the arm's reach, with an elbow that lays
 * the forearm at the grasp's angle to the line to the target; of those found,
 * the one whose hand turns least from the carry's.
 * Parameter arm: The rider's lance arm.
 * Parameter shoulder: The right shoulder, seat-frame metres.
 * Parameter tool: The held lance in the hand's frame.
 * Parameter target: The target's point, seat-frame metres.
 * Parameter from: The carry's hand rotation, seat frame.
 * Parameter horse: The horse's body, which the carriage keeps clear of.
 * Parameter reaches: Whether the arm's own fit holds a carriage.
 * Returns: The carriage, or undefined when none lays the point on the target.
 */
function prepareStriking(
  arm: HumanLanceCouchCarriage.IArm,
  shoulder: IAutoMovieVector3,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  from: IAutoMovieQuaternion,
  horse: HumanLanceCouchClear.IHorseBody,
  reaches: (laid: HumanLanceCouchCarriage.ICarriage) => number,
): (target: IAutoMovieVector3) => HumanLanceCouchCarriage.ICarriage | undefined {
  const reach: number = arm.upperArm + arm.fore;
  const carriage: ReturnType<typeof prepareHumanLanceCouchCarriage> =
    prepareHumanLanceCouchCarriage(arm, shoulder, tool);
  const clear: ReturnType<typeof prepareHumanLanceCouchClear> =
    prepareHumanLanceCouchClear(horse);
  return (
    target: IAutoMovieVector3,
  ): HumanLanceCouchCarriage.ICarriage | undefined => {
    const options: HumanLanceCouchPick.IOption[] = [];
    for (let up: number = -90; up <= 90; up += UPDOWN)
      for (
        let around: number = 0;
        around < 360;
        around += HumanLanceCouchHanging.AROUND
      ) {
        const a: number = (around * Math.PI) / 180;
        const e: number = (up * Math.PI) / 180;
        const back: IAutoMovieVector3 = {
          x: Math.cos(e) * Math.sin(a),
          y: Math.sin(e),
          z: Math.cos(e) * Math.cos(a),
        };
        const grip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          target,
          AutoMovieEngineVector3.scale(back, tool.length),
        );
        if (AutoMovieEngineVector3.distance(grip, shoulder) > reach) continue;
        try {
          const laid: HumanLanceCouchCarriage.ICarriage = carriage(
            grip,
            AutoMovieEngineVector3.scale(back, -1),
          );
          if (!clear(laid)) continue;
          options.push({
            laid,
            turn: AutoMovieEngineQuaternion.angle(laid.hand.rotation, from),
          });
        } catch (error: unknown) {
          if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
        }
      }
    return HumanLanceCouchPick(options, reaches).laid;
  };
}

/*
 * The law's context.
 */
type Context =
  IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLanceCouch>;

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

import { prepareResolveHumanTrunk } from "../../trunk-pose/prepareResolveHumanTrunk";
import { trajectoryArmGoal } from "../../arm-placement/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareStrikingHeldGoal } from "../../striking-held/prepareStrikingHeldGoal";
import { prepareStrikingReachMiss } from "../../striking-held/prepareStrikingReachMiss";
import { readStrikingHeldGrips } from "../../striking-held/readStrikingHeldGrips";
import { readStrikingHeldProps } from "../../striking-held/readStrikingHeldProps";
import { readStrikingHeldTool } from "../../striking-held/readStrikingHeldTool";
import {
  type IHumanLanceCouchCarriageArm,
  type IHumanLanceCouchCarriageCarriage,
} from "./HumanLanceCouchCarriage";
import { type IHumanLanceCouchClearHorseBody } from "./HumanLanceCouchClear";
import {
  HUMAN_LANCE_COUCH_DATA_LEVEL,
  HUMAN_LANCE_COUCH_DATA_FRAME,
  HUMAN_LANCE_COUCH_DATA_REACH,
} from "./HumanLanceCouchData";
import { HumanLanceCouchHanging, HUMAN_LANCE_COUCH_HANGING_AROUND } from "./HumanLanceCouchHanging";
import { HumanLanceCouchPick, type IHumanLanceCouchPickOption } from "./HumanLanceCouchPick";
import {
  HumanMountedFrame,
  type IHumanMountedFrameReader,
  humanMountedFrameMove,
  HUMAN_MOUNTED_FRAME_LOCAL,
  prepareHumanMountedFrameContact,
} from "./HumanMountedFrame";
import {
  prepareHumanMountedPresentationTurn,
  humanMountedPresentationBearing,
} from "./HumanMountedPresentation";
import { prepareHumanUnseatPoseReach } from "./HumanUnseatPose";
import { prepareHumanLanceCouchCarriage } from "./prepareHumanLanceCouchCarriage";
import { prepareHumanLanceCouchClear } from "./prepareHumanLanceCouchClear";
import { preparePlace as humanHandPreparePlace } from "../../hand-placement/human-hand/preparePlace";

/**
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

/**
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
  const carrier: IHumanMountedFrameReader = HumanMountedFrame(
    support,
    params.on,
    params.frame ?? "seat",
  );
  const local: IAutoMovieMotionHumanPosture = humanMountedFrameMove(
    context.entry.posture,
    carrier(context.offset),
    HUMAN_MOUNTED_FRAME_LOCAL,
  );
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool = readStrikingHeldTool(
    context,
    "right",
    params.prop,
    // A round shaft has no edge: the lance rolls freely about its axis in the hand.
    { tip: "tip" },
  );
  const goal = prepareStrikingHeldGoal(context, tool, tool.length);
  const m = context.body.measure;
  // The hand's own line and reach to the grip socket, from the body's hand placed with no turn at the origin.
  const wrist: IAutoMovieVector3 = humanHandPreparePlace(
    context.body,
    "right",
    "grip",
    "relaxed",
  )({ x: 0, y: 0, z: 0 }, AutoMovieEngineQuaternion.identity()).point;
  const arm: IHumanLanceCouchCarriageArm = {
    upperArm: m.upperArm,
    fore: m.forearm + AutoMovieEngineVector3.length(wrist),
    line: AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.scale(wrist, -1),
    ),
  };

  // The stations in the seat frame, from the seated root.
  // The right shoulder where the seated body actually holds it, in the seat frame.
  const shoulder: IAutoMovieVector3 = prepareResolveHumanTrunk(context.body)(
    local,
  )[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const level: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    HUMAN_LANCE_COUCH_DATA_LEVEL,
  );
  // The hand the rider enters with, in the seat frame: the carry turns from it as little as it can.
  const holding: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(carrier(context.offset).rotation),
    preparePoseBones(context.body, ["rightHand"])(context.entry.pose)[
      AutoMovieEngineBoneIndex.rightHand
    ]!.worldRotation,
  );
  // The horse's body the carriages keep clear of: its rest shapes, the seat contact's point in its model.
  const seatContact: IAutoMovieAffordance | undefined =
    support.prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === (params.frame ?? "seat"),
    );
  const horse: IHumanLanceCouchClearHorseBody = {
    shapes: support.prop.shapes ?? [],
    seat: seatContact?.frame.translation ?? { x: 0, y: 0, z: 0 },
  };
  // A carriage the arm's own fit holds within the stroke's bound, judged on the seated body in the seat frame.
  const missed: ReturnType<typeof prepareStrikingReachMiss> =
    prepareStrikingReachMiss(context, tool, tool.length);
  function reaches(laid: IHumanLanceCouchCarriageCarriage): number {
    return missed(laid.hand, local);
  }
  const carried: IHumanLanceCouchCarriageCarriage = HumanLanceCouchHanging(
    arm,
    shoulder,
    tool,
    level,
    holding,
    horse,
    reaches,
  );

  // The target's point in the seat frame at an act second.
  const targetAt: (t: number) => IAutoMovieVector3 =
    prepareHumanMountedFrameContact(target, params.target.point);
  function seen(t: number): IAutoMovieVector3 {
    const film: number = context.offset + t;
    const seat: IAutoMovieRigidTransform = carrier(film);
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(seat.rotation),
      AutoMovieEngineVector3.subtract(targetAt(film), seat.position),
    );
  }
  const armReach: number = arm.upperArm + arm.fore;
  const striking: (
    target: IAutoMovieVector3,
  ) => IHumanLanceCouchCarriageCarriage | undefined = prepareStriking(
    arm,
    shoulder,
    tool,
    carried.hand.rotation,
    horse,
    reaches,
  );
  // A carriage that lays the point on the target at an act second, if any.
  function at(t: number): IHumanLanceCouchCarriageCarriage | undefined {
    return striking(seen(t));
  }

  // The strike: the first frame at which a carriage lays the point on the target.
  let strike: number | undefined;
  let lowering: IHumanLanceCouchCarriageCarriage | undefined;
  let nearest: number = Infinity;
  let closest: number = 0;
  for (
    let t: number = 0;
    t <= params.duration;
    t += HUMAN_LANCE_COUCH_DATA_FRAME
  ) {
    const apart: number =
      AutoMovieEngineVector3.distance(seen(t), shoulder) -
      (tool.length + armReach);
    if (apart < nearest) {
      nearest = apart;
      closest = t;
    }
    if (apart > 0) continue;
    const found: IHumanLanceCouchCarriageCarriage | undefined = at(t);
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
  const landed: IHumanLanceCouchCarriageCarriage = lowering;
  prepareHumanMountedPresentationTurn(
    "right",
    "target",
  )(humanMountedPresentationBearing(0, local.root, struck), 0);
  // The two carriages, laid once in the seat frame from the arm's own line: the carry along `level`, the strike on the line to the target exactly, so the point meets it.

  const duration: number = params.duration;
  const shapes: NonNullable<IAutoMovieMotionHumanPropReader["prop"]["shapes"]> =
    support.prop.shapes ?? [];
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function ease(t: number, start: number): number {
    return share(Math.min(1, Math.max(0, (t - start) / params.lower)));
  }
  // The two carriages' hand and elbow, between them by the lowering's share.
  const handPoint: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(carried.hand.point, landed.hand.point);
  const handTurn: (ratio: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(
      carried.hand.rotation,
      landed.hand.rotation,
    );
  const elbowPoint: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(carried.elbow, landed.elbow);
  const leftRein: (t: number) => IAutoMovieVector3 =
    prepareHumanMountedFrameContact(support, "leftRein");
  const rightRein: (t: number) => IAutoMovieVector3 =
    prepareHumanMountedFrameContact(support, "rightRein");
  const reach: ReturnType<typeof prepareHumanUnseatPoseReach> =
    prepareHumanUnseatPoseReach("left");
  const windows: IAutoMovieMotionHumanContactWindow[] = [
    ...readStrikingHeldGrips(tool),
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
      { name: "lowering", time: (strike - params.lower) },
      { name: "strike", time: strike },
      {
        name: "raised",
        time: Math.min(duration, strike + params.lower),
      },
    ],
    contact: "strike",
    contacts: windows,
    base: entered,
    holds: readStrikingHeldProps(context, tool),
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
      const film: number = context.offset + clamped;
      // Down onto the target's line before the strike, back to the couch after it.
      const down: number =
        clamped < strike
          ? ease(clamped, strike - params.lower)
          : 1 - ease(clamped, strike);
      const now: IAutoMovieRigidTransform = carrier(film);
      function toWorld(p: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieEngineVector3.add(
          now.position,
          AutoMovieEngineQuaternion.rotateVector(now.rotation, p),
        );
      }
      const shown: IAutoMovieMotionHumanPosture = humanMountedFrameMove(
        local,
        HUMAN_MOUNTED_FRAME_LOCAL,
        now,
      );
      // Eased between the two carriages in the seat frame, then carried into the world.
      const frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
        point: toWorld(handPoint(down)),
        rotation: AutoMovieEngineQuaternion.multiply(now.rotation, handTurn(down)),
      };
      // The lance arm keeps clear of the horse's own body, its shapes carried on its frame at this second, so a couch through the horse refuses naming its part.
      const placed: IAutoMovieRigidTransform = support.frame(film);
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
            toWorld(elbowPoint(down)),
          ),
          clearExternal: horse,
        },
      };
      // The bridle hand: both reins at their middle.
      const reins: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
        leftRein(film),
        rightRein(film),
      )(0.5);
      return reach(shown, reins, 1);
    },
  };

  // Both arms are laid as planned trajectories on these goals, so no instant refits them afresh: the lance arm clear of the horse's body, then the bridle arm on its own, whose hand holds the reins over the horse's tack.
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: 0,
    ready: Math.min(HUMAN_LANCE_COUCH_DATA_REACH, duration),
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

/**
 * And above and below the target's level, in degrees.
 */
const UPDOWN: number = 10;

/**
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
  arm: IHumanLanceCouchCarriageArm,
  shoulder: IAutoMovieVector3,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  from: IAutoMovieQuaternion,
  horse: IHumanLanceCouchClearHorseBody,
  reaches: (laid: IHumanLanceCouchCarriageCarriage) => number,
): (target: IAutoMovieVector3) => IHumanLanceCouchCarriageCarriage | undefined {
  const reach: number = arm.upperArm + arm.fore;
  const carriage: ReturnType<typeof prepareHumanLanceCouchCarriage> =
    prepareHumanLanceCouchCarriage(arm, shoulder, tool);
  const clear: ReturnType<typeof prepareHumanLanceCouchClear> =
    prepareHumanLanceCouchClear(horse);
  return (
    target: IAutoMovieVector3,
  ): IHumanLanceCouchCarriageCarriage | undefined => {
    const options: IHumanLanceCouchPickOption[] = [];
    for (let up: number = -90; up <= 90; up += UPDOWN)
      for (
        let around: number = 0;
        around < 360;
        around += HUMAN_LANCE_COUCH_HANGING_AROUND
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
          const laid: IHumanLanceCouchCarriageCarriage = carriage(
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

/**
 * The law's context.
 */
type Context =
  IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLanceCouch>;

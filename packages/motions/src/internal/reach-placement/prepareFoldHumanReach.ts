import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";
import { DOWN } from "../reference-frames/DOWN";
import { FORWARD } from "../reference-frames/FORWARD";
import { ZERO } from "../reference-frames/ZERO";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import type { IHumanReachTrajectoryGoal } from "./IHumanReachTrajectoryGoal";
import type { IFolded } from "./prepare-fold-human-reach/IFolded";
import { prepareHumanReachGoalSample } from "./prepareHumanReachGoalSample";

/**
 * A middle-joint goal's read (an elbow, a forearm's point, a knee or a shin's
 * point laid on the effector frame). A stated fold (`props.fold`, degrees)
 * flexes the middle joint by it, as a check hangs the shank below a raised
 * knee. Otherwise the elbow and the knee fold the limb at the middle joint's
 * flexion range end (`AutoMovieMotionHumanLimits`), as a strike with the elbow
 * or the knee folds the distal segment fully behind the striking joint, and a
 * forearm's or a shin's point lands with the limb near its extension, flexed
 * by the reach margin's least flexion (the defaults' `reach.margin`), as a
 * forearm smash or a round kick's shin lands. The fold lies in the
 * plane through the root joint (the shoulder or the hip), the middle joint
 * and the bend's hint, the distal segment folding away from the hint, the side
 * the joint points to. With no hint (a leg with no pole), the joint points
 * where the least swing that lays the hanging limb (straight down) on the
 * upper segment carries the posture's front, so the shank folds to the
 * thigh's back however high the knee rises: down below a level thigh, under
 * the buttock below a thigh raised past it. For a reachable shin point without
 * an authored fold, solve the knee against the contacted share of the shank.
 * The end joint's goal is the folded segment's end. An elbow
 * or knee goal places the bend at the contact point and gives it priority
 * over the distal joint's rotation. The root joint and the hint are read on
 * the posture so far at each second.
 */
export function prepareFoldHumanReach(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
  limb: "arm" | "leg",
  share: number,
  frame: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieRigidTransform,
  toward:
    | ((posture: IAutoMovieMotionHumanPosture, t: number) => IAutoMovieVector3)
    | undefined,
): IFolded {
  const placement: Pick<IAutoMovieHumanLimbGoal, "elbow" | "bendPlaced"> =
    props.goal.effector.type === "elbow"
      ? { elbow: "placed" }
      : props.goal.effector.type === "knee"
        ? { bendPlaced: true }
        : {};
  const left: boolean = props.side === "left";
  const lower: number =
    limb === "arm" ? context.body.measure.forearm : context.body.measure.shank;
  const segment: number = share * lower;
  const thigh: number = context.body.measure.thigh;
  const middle: AutoMovieHumanoidBone =
    limb === "arm"
      ? left
        ? "leftLowerArm"
        : "rightLowerArm"
      : left
        ? "leftLowerLeg"
        : "rightLowerLeg";
  const root: AutoMovieHumanoidBone =
    limb === "arm"
      ? left
        ? "leftUpperArm"
        : "rightUpperArm"
      : left
        ? "leftUpperLeg"
        : "rightUpperLeg";
  const least: IAutoMovieMotionHumanDefault.INumbered | undefined =
    share === 0 || props.fold !== undefined
      ? undefined
      : AutoMovieMotionHumanDefaults.number(context, { key: "reach.margin" });
  const flexion: number =
    props.fold ??
    (least === undefined
      ? (AutoMovieMotionHumanLimits.of(context).joints[middle]?.flexion
          ?.maximum ?? 0)
      : least.value);
  const fold: number = (flexion * Math.PI) / 180;
  const axial: number = Math.cos(fold);
  const lateral: number = Math.sin(fold);
  const linked: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame(
    context,
    { type: "link", link: root },
  );
  const swing: (target: IAutoMovieVector3) => IAutoMovieQuaternion =
    AutoMovieCoreMath.prepareRotationBetween(DOWN);
  function place(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    target: IAutoMovieRigidTransform,
    pole: IAutoMovieVector3 | undefined,
  ): IAutoMovieResult<IAutoMovieHumanLimbGoal, IAutoMovieMotionError, null> {
    const at: IAutoMovieVector3 = target.position;
    const observed: ReturnType<ReturnType<typeof linked>["at"]> = linked(
      (): IAutoMovieMotionHumanPosture => posture,
    ).at(t);
    if (!observed.success) return observed;
    const shoulder: IAutoMovieVector3 = observed.value.position;
    const front: IAutoMovieVector3 | undefined =
      pole === undefined
        ? prepareHumanFramePoint({ origin: ZERO, yaw: posture.yaw })(FORWARD)
        : undefined;
    function awayFromPole(along: IAutoMovieVector3, joint: IAutoMovieVector3): IAutoMovieVector3 {
      const offset: IAutoMovieVector3 =
        pole === undefined
          ? AutoMovieCoreQuaternion.rotateVector(swing(along), front!)
          : AutoMovieCoreVector3.subtract(pole, joint);
      const square: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        offset,
        AutoMovieCoreVector3.scale(
          along,
          AutoMovieCoreVector3.dot(offset, along),
        ),
      );
      // A hint on the upper segment's line names no side: fold downward.
      if (AutoMovieCoreVector3.length(square) > 1e-9)
        return AutoMovieCoreVector3.normalize(AutoMovieCoreVector3.scale(square, -1));
      const down: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        DOWN, along, -AutoMovieCoreVector3.dot(DOWN, along),
      );
      return AutoMovieCoreVector3.length(down) > 1e-9
        ? AutoMovieCoreVector3.normalize(down)
        : AutoMovieCoreQuaternion.rotateVector(swing(along), FORWARD);
    }
    // Ozz IKTwoBoneJob::ComputeMidJoint and ComputeStartJoint (744eb9d99f60).
    // The triangle ends at the material point. Extend its second edge
    // through the target to the ankle without changing the knee again.
    if (limb === "leg" && segment > 0 && props.fold === undefined) {
      const line: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(at, shoulder);
      const distance: number = AutoMovieCoreVector3.length(line);
      if (distance > 0 && distance >= Math.abs(thigh - segment) && distance <= thigh + segment) {
        const axis: IAutoMovieVector3 = AutoMovieCoreVector3.scale(line, 1 / distance);
        const along: number = (thigh ** 2 + distance ** 2 - segment ** 2) / (2 * distance);
        const height: number = Math.sqrt(Math.max(0, thigh ** 2 - along ** 2));
        const bend: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
          AutoMovieCoreVector3.addScaled(shoulder, axis, along),
          awayFromPole(axis, at),
          -height,
        );
        const point: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
          bend, AutoMovieCoreVector3.subtract(at, bend), 1 / share,
        );
        return { ...observed, value: { point, bend, bendPlaced: true } };
      }
    }
    function distal(joint: IAutoMovieVector3): IAutoMovieVector3 {
      const along: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.subtract(joint, shoulder),
      );
      return AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(along, axial),
        AutoMovieCoreVector3.scale(awayFromPole(along, joint), lateral),
      );
    }
    let joint: IAutoMovieVector3 = at;
    let direction: IAutoMovieVector3 = distal(joint);
    if (share > 0) {
      joint = AutoMovieCoreVector3.subtract(
        at,
        AutoMovieCoreVector3.scale(direction, segment),
      );
      direction = distal(joint);
    }
    const value: IAutoMovieHumanLimbGoal = {
      point: AutoMovieCoreVector3.add(
        joint,
        AutoMovieCoreVector3.scale(direction, lower),
      ),
      bend: joint,
      ...placement,
    };
    return { ...observed, value };
  }
  const read: ReturnType<typeof prepareHumanReachGoalSample> = prepareHumanReachGoalSample<IAutoMovieVector3 | undefined>(
    frame,
    toward ?? ((): undefined => undefined),
    props.trace,
    place,
  );
  return { read, uses: least === undefined ? [] : [least.use] };
}

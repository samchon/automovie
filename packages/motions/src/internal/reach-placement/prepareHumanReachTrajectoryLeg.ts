import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorFoot,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareHumanHandAlignment,
} from "../../posture/internal/prepareHumanHandAlignment";
import { HUMAN_REACH_AHEAD } from "./HUMAN_REACH_AHEAD";
import { HUMAN_REACH_UP } from "./HUMAN_REACH_UP";
import type { HumanReachTrajectoryRead } from "../../compose/internal/HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryGoal } from "./IHumanReachTrajectoryGoal";
import { prepareFoldHumanReach } from "./prepareFoldHumanReach";
import { prepareFreeHumanReach } from "../../compose/internal/prepareFreeHumanReach";
import { prepareHumanReachEffectorFrame } from "./prepareHumanReachEffectorFrame";

/*
 * A leg goal's read: the ankle goal that lays the foot's named sole point on
 * the effector frame, the knee bent toward its hint ahead of the knee along
 * the posture's heading (`AutoMovieMotionHumanBend.prepareKnee`) or toward the
 * named pole.
 * Parameter context: The occurrence's context.
 * Parameter props: The goal and its reading.
 * Returns: The read.
 * Refuses with `parameter` (axis `goal.effector`) for an effector other
 * than a foot, and (axis `knee`) for a bend other than a pole.
 */
export function prepareHumanReachTrajectoryLeg(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
): HumanReachTrajectoryRead {
  const effector: IAutoMovieMotionHumanEffector = props.goal.effector;
  if (
    effector.type !== "foot" &&
    effector.type !== "knee" &&
    effector.type !== "shin"
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "goal.effector",
      value: effector.type,
      feasible: { kind: "alternatives", values: ["foot", "knee", "shin"] },
      reason: `a leg's reach puts a foot point, the knee or the shin on its goal, not the ${effector.type}`,
      fix: "name a foot point, the knee or the shin as the effector",
    });
  if (props.bend !== undefined && props.bend.type !== "pole")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "knee",
      value: props.bend.type,
      feasible: { kind: "alternatives", values: ["pole"] },
      reason: "the bend presets and elbow rules place an elbow, not a knee",
      fix: "name a pole the knee bends toward, or leave the knee to the heading",
    });
  const pole: IAutoMovieMotionFrameTarget | undefined =
    props.bend?.type === "pole" ? props.bend.target : undefined;
  const knee: ReturnType<typeof prepareKnee> = prepareKnee(
    context,
    props.side,
    pole,
  );
  if (effector.type === "knee" || effector.type === "shin") {
    const folded = prepareFoldHumanReach(
      context,
      props,
      "leg",
      effector.type === "shin" ? (effector.at ?? SHIN) : 0,
      prepareHumanReachEffectorFrame(context, props),
      knee,
    );
    props.uses.push(...folded.uses);
    return folded.read;
  }
  const socket: IAutoMovieHumanoidSurfaces.IFrame = soleSocket(
    context,
    props.side,
    effector.point ?? "sole",
  );
  const contact: IAutoMovieVector3 = footLocal(context, props.side, socket);
  const align: (
    world: Pick<IAutoMovieMotionHumanHand.IFrame, "normal" | "forward">,
  ) => IAutoMovieQuaternion = prepareHumanHandAlignment({
    normal: socket.normal,
    forward: socket.forward ?? HUMAN_REACH_AHEAD,
  });
  const frame: ReturnType<typeof prepareHumanReachEffectorFrame> =
    prepareHumanReachEffectorFrame(context, props);
  const free = prepareFreeHumanReach(context, props);
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieHumanLimbGoal => {
    const at: IAutoMovieRigidTransform = frame(posture, t);
    const rotation: IAutoMovieQuaternion = align({
      normal: AutoMovieEngineQuaternion.rotateVector(
        at.rotation,
        HUMAN_REACH_UP,
      ),
      forward: AutoMovieEngineQuaternion.rotateVector(
        at.rotation,
        HUMAN_REACH_AHEAD,
      ),
    });
    return {
      point: AutoMovieEngineVector3.subtract(
        at.position,
        AutoMovieEngineQuaternion.rotateVector(rotation, contact),
      ),
      rotation,
      bend: knee(posture, t),
      contact,
      ...free(t, at.position, rotation),
    };
  };
}

/*
 * The knee's hint at a second: the pole's origin, or the place ahead of the
 * knee along the posture's heading.
 */
function prepareKnee(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  pole: IAutoMovieMotionFrameTarget | undefined,
): (posture: IAutoMovieMotionHumanPosture, t: number) => IAutoMovieVector3 {
  if (pole === undefined)
    return AutoMovieMotionHumanBend.prepareKnee(context.body, side);
  const framed: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame(
    context,
    pole,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieVector3 =>
    framed((): IAutoMovieMotionHumanPosture => posture).at(t).position;
}

/*
 * Where a shin strikes when its effector names no share: seven tenths of the
 * way from the knee to the ankle, the round kick's lower shin
 * (`IAutoMovieMotionHumanEffectorShin.at`).
 */
const SHIN: number = 0.7;

/*
 * A foot's sole socket by its point name.
 */
function soleSocket(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  point: NonNullable<IAutoMovieMotionHumanEffectorFoot["point"]>,
): IAutoMovieHumanoidSurfaces.IFrame {
  const name: AutoMovieHumanoidSocket = `${point}${side === "left" ? "Left" : "Right"}`;
  return context.body.surfaces.sockets[name];
}

/*
 * A sole socket's point relative to the ankle, in the foot's rest frame: on
 * the foot as given, on the toes carried by the toes' joint's rest offset from
 * the ankle (the canonical rig rests unrotated).
 */
function footLocal(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  socket: IAutoMovieHumanoidSurfaces.IFrame,
): IAutoMovieVector3 {
  const foot: AutoMovieHumanoidBone =
    side === "left" ? "leftFoot" : "rightFoot";
  if (socket.bone === foot) return socket.point;
  const ankle: IAutoMovieVector3 | undefined =
    context.body.rest[AutoMovieEngineBoneIndex[foot]];
  const joint: IAutoMovieVector3 | undefined =
    context.body.rest[AutoMovieEngineBoneIndex[socket.bone]];
  if (ankle === undefined || joint === undefined) return socket.point;
  return AutoMovieEngineVector3.add(
    socket.point,
    AutoMovieEngineVector3.subtract(joint, ankle),
  );
}

import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanHandAlignment } from "../hand-kinematics/prepareHumanHandAlignment";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { FORWARD } from "../reference-frames/FORWARD";
import { UP } from "../reference-frames/UP";
import type { HumanReachTrajectoryRead } from "./HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryGoal } from "./IHumanReachTrajectoryGoal";
import { SHIN } from "./prepare-human-reach-trajectory-leg/SHIN";
import { footLocal } from "./prepare-human-reach-trajectory-leg/footLocal";
import { prepareKnee } from "./prepare-human-reach-trajectory-leg/prepareKnee";
import { soleSocket } from "./prepare-human-reach-trajectory-leg/soleSocket";
import { prepareFoldHumanReach } from "./prepareFoldHumanReach";
import { prepareFreeHumanReach } from "./prepareFreeHumanReach";
import { prepareHumanReachEffectorFrame } from "./prepareHumanReachEffectorFrame";
import { prepareHumanReachGoalSample } from "./prepareHumanReachGoalSample";
import { readHumanLegLengths } from "./readHumanLegLengths";

/**
 * A leg goal's read: the ankle goal that lays the foot's named sole point on
 * the effector frame, the knee bent toward its hint ahead of the knee along
 * the posture's heading (`AutoMovieMotionHumanBend.prepareKnee`) or toward the
 * named pole. A knee or shin goal folds the shank away from the named pole,
 * or with none to the thigh's back (`prepareFoldHumanReach`).
 * Parameter context: The occurrence's context.
 * Parameter props: The goal and its reading.
 * Returns: The read.
 * Refuses with `parameter` (axis `goal.effector`) for an effector other
 * than a foot, knee or shin, and (axis `knee`) for a bend other than a pole.
 */
export function prepareHumanReachTrajectoryLeg(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
): IAutoMovieResult<HumanReachTrajectoryRead, IAutoMovieMotionError, null> {
  const effector: IAutoMovieMotionHumanEffector = props.goal.effector;
  if (effector.type === "shin" && effector.at !== undefined &&
      (effector.at < 0 || effector.at > 1))
    return refuseHumanMotion({
      performer: context.subject,
      kind: "parameter",
      axis: "goal.effector.at",
      value: effector.at,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason: "the shin point lies outside the segment from knee to ankle",
      fix: "name a share between zero and one",
    }, context.offset + props.opening);
  if (
    effector.type !== "foot" &&
    effector.type !== "knee" &&
    effector.type !== "shin"
  )
    return refuseHumanMotion({
      performer: context.subject,
      kind: "parameter",
      axis: "goal.effector",
      value: effector.type,
      feasible: { kind: "alternatives", values: ["foot", "knee", "shin"] },
      reason: `a leg's reach puts a foot point, the knee or the shin on its goal, not the ${effector.type}`,
      fix: "name a foot point, the knee or the shin as the effector",
    }, context.offset + props.opening);
  if (props.bend !== undefined && props.bend.type !== "pole")
    return refuseHumanMotion({
      performer: context.subject,
      kind: "parameter",
      axis: "knee",
      value: props.bend.type,
      feasible: { kind: "alternatives", values: ["pole"] },
      reason: "the bend presets and elbow rules place an elbow, not a knee",
      fix: "name a pole the knee bends toward, or leave the knee to the heading",
    }, context.offset + props.opening);
  const pole: IAutoMovieMotionFrameTarget | undefined =
    props.bend?.type === "pole" ? props.bend.target : undefined;
  const knee: ReturnType<typeof prepareKnee> = prepareKnee(
    context,
    props.side,
    pole,
  );
  if (effector.type === "knee" || effector.type === "shin") {
    // A driven shin moves the material target before resolving the knee.
    // Leave the target and its pole in world space until the drive is known.
    const share: number = effector.type === "shin" ? (effector.at ?? SHIN) : 0;
    const target: ReturnType<typeof prepareHumanReachEffectorFrame> =
      prepareHumanReachEffectorFrame(context, props);
    function pointReader(): HumanReachTrajectoryRead {
      return prepareHumanReachGoalSample(
        target,
        knee,
        props.trace,
        (
          _posture: IAutoMovieMotionHumanPosture,
          _time: number,
          at: IAutoMovieRigidTransform,
          bend: IAutoMovieVector3,
        ): IAutoMovieResult<IAutoMovieHumanLimbGoal, IAutoMovieMotionError, null> => ({
          success: true,
          value: { point: at.position, bend },
        }),
      );
    }
    if (props.driveShin && effector.type === "shin")
      return { success: true, value: pointReader() };
    const folded: ReturnType<typeof prepareFoldHumanReach> = prepareFoldHumanReach(
      context,
      props,
      "leg",
      share,
      target,
      pole === undefined ? undefined : knee,
    );
    props.uses.push(...folded.uses);
    if (props.shift && props.fold === undefined && share > 0) {
      // Measure the requested point before solving the knee. The same
      // target reader owns the frozen opening and its findings in both stages.
      const { thigh, shank }: ReturnType<typeof readHumanLegLengths> =
        readHumanLegLengths(context.body, props.side);
      const radius: number = thigh + share * shank;
      const material: { read: HumanReachTrajectoryRead; radius: number } = {
        read: pointReader(),
        radius,
      };
      folded.read.material = (): typeof material => material;
    }
    return { success: true, value: folded.read };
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
    forward: socket.forward ?? FORWARD,
  });
  const frame: ReturnType<typeof prepareHumanReachEffectorFrame> =
    prepareHumanReachEffectorFrame(context, props);
  const free: ReturnType<typeof prepareFreeHumanReach> = prepareFreeHumanReach(
    context,
    props,
  );
  // Invert the sole offset once for a world frame. A moving sole uses
  // the same closed form at its current observation, before trace and IK.
  function ankle(at: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
    const rotation: IAutoMovieQuaternion = align({
      normal: AutoMovieCoreQuaternion.rotateVector(at.rotation, UP),
      forward: AutoMovieCoreQuaternion.rotateVector(at.rotation, FORWARD),
    });
    return {
      position: AutoMovieCoreVector3.subtract(
        at.position,
        AutoMovieCoreQuaternion.rotateVector(rotation, contact),
      ),
      rotation,
    };
  }
  const fixed: IAutoMovieRigidTransform | undefined =
    frame.fixed === undefined ? undefined : ankle(frame.fixed);
  const read: HumanReachTrajectoryRead = prepareHumanReachGoalSample(frame, knee, props.trace, (
    _posture: IAutoMovieMotionHumanPosture,
    t: number,
    at: IAutoMovieRigidTransform,
    bend: IAutoMovieVector3,
  ): IAutoMovieResult<IAutoMovieHumanLimbGoal, IAutoMovieMotionError, null> => {
    const { position: point, rotation }: IAutoMovieRigidTransform = fixed ?? ankle(at);
    const freedom: ReturnType<typeof free> = free(t, at.position, rotation);
    if (!freedom.success) return freedom;
    const value: IAutoMovieHumanLimbGoal = {
      point: fixed === undefined ? point : { ...point },
      rotation: fixed === undefined ? rotation : { ...rotation },
      bend,
      contact: { ...contact },
      ...freedom.value,
    };
    return { ...freedom, value };
  });
  return { success: true, value: read };
}

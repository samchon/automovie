import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { HumanReachEffectorFrame } from "./HumanReachEffectorFrame";
import type { HumanReachTrajectoryRead } from "./HumanReachTrajectoryRead";
import type { IHumanReachSample } from "./IHumanReachSample";
import { observeHumanReach } from "./observeHumanReach";

/**
 * Resolve the target and bend on the same carried posture before fitting.
 *
 * A trace's step is stated in the goal's frame: it moves the whole goal,
 * including the bend, by the effector frame that placed it less the
 * effector's own turn there (`HumanReachEffectorFrame.face`), so the path
 * runs along the frame it names however the effector is laid on it.
 */
export function prepareHumanReachGoalSample<Hint>(
  frame: HumanReachEffectorFrame,
  hint: IHumanReachSample<Hint>,
  trace: ((time: number) => IAutoMovieVector3) | undefined,
  goal: (
    posture: IAutoMovieMotionHumanPosture,
    time: number,
    frame: IAutoMovieRigidTransform,
    hint: Hint,
  ) => IAutoMovieResult<IAutoMovieHumanLimbGoal, IAutoMovieMotionError, null>,
): HumanReachTrajectoryRead {
  const unface: IAutoMovieQuaternion | undefined =
    trace === undefined || frame.face === undefined
      ? undefined
      : AutoMovieCoreQuaternion.inverse(frame.face);
  // One observation supplies both the goal and its trace step.
  function place(
    posture: IAutoMovieMotionHumanPosture,
    time: number,
    at: IAutoMovieRigidTransform,
    pole: Hint,
  ): ReturnType<typeof goal> {
    const result: ReturnType<typeof goal> = goal(posture, time, at, pole);
    if (!result.success || trace === undefined) return result;
    const placed: IAutoMovieHumanLimbGoal = result.value;
    const shift: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      unface === undefined
        ? at.rotation
        : AutoMovieCoreQuaternion.multiply(at.rotation, unface),
      trace(time),
    );
    return {
      ...result,
      value: {
        ...placed,
        point: AutoMovieCoreVector3.add(placed.point, shift),
        bend: AutoMovieCoreVector3.add(placed.bend, shift),
      },
    };
  }
  function read(
    posture: IAutoMovieMotionHumanPosture,
    time: number,
  ): IAutoMovieHumanLimbGoal {
    const admitted: ReturnType<typeof goal> = place(
      posture,
      time,
      frame(posture, time),
      hint(posture, time),
    );
    if (!admitted.success)
      throw new Error("Playback requested a reach goal outside its admitted trajectory.");
    return admitted.value;
  }
  function observe(
    posture: IAutoMovieMotionHumanPosture,
    time: number,
    axes?: (rotation: IAutoMovieQuaternion) => void,
  ): IAutoMovieResult<IAutoMovieHumanLimbGoal, IAutoMovieMotionError, null> {
    const at: ReturnType<typeof observeHumanReach<IAutoMovieRigidTransform>> = observeHumanReach(
      frame,
      posture,
      time,
      axes,
    );
    if (!at.success) return at;
    const pole: ReturnType<typeof observeHumanReach<Hint>> = observeHumanReach(
      hint,
      posture,
      time,
    );
    if (!pole.success) return withContactWarnings(pole, at);
    return withContactWarnings(
      place(posture, time, at.value, pole.value),
      at,
      pole,
    );
  }
  return Object.assign(read, { observe });
}

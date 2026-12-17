import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { DOWN } from "../reference-frames/DOWN";
import { readHumanLegLengths } from "./readHumanLegLengths";
import { readHumanLimbPoint } from "./readHumanLimbPoint";
import { readHumanReachForward } from "./readHumanReachForward";

/**
 * Solve the triangle ending at the material point, then extend the lower
 * edge to the ankle. See ozz-animation 744eb9d99f60, IKTwoBoneJob,
 * ComputeMidJoint and ComputeStartJoint. Only generated via points can
 * move to the reach boundary. The contact and stated chamber are exact.
 */
export function prepareHumanShin(
  context: IAutoMovieMotionHumanActionContext,
  share: number,
  side: AutoMovieHumanSide,
): (
  hip: IAutoMovieVector3,
  mark: IAutoMovieVector3,
  pole: IAutoMovieVector3 | IHeading,
  time: number,
  exact: boolean,
) => IAutoMovieResult<IAutoMovieHumanLimbGoal, IAutoMovieMotionError, null> {
  const { thigh, shank }: ReturnType<typeof readHumanLegLengths> = readHumanLegLengths(
    context.body,
    side,
  );
  const segment: number = share * shank;
  const minimum: number = Math.abs(thigh - segment);
  const maximum: number = thigh + segment;
  const square: number = thigh ** 2 - segment ** 2;
  const swing: (axis: IAutoMovieVector3) => IAutoMovieQuaternion =
    AutoMovieCoreMath.prepareRotationBetween(DOWN);
  return (
    hip: IAutoMovieVector3,
    mark: IAutoMovieVector3,
    pole: IAutoMovieVector3 | IHeading,
    time: number,
    exact: boolean,
  ): IAutoMovieResult<IAutoMovieHumanLimbGoal, IAutoMovieMotionError, null> => {
    const line: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(mark, hip);
    const distance: number = AutoMovieCoreVector3.length(line);
    // Roundoff in subtracting world coordinates at full extension.
    const epsilon: number = 1e-12;
    if (
      distance <= epsilon ||
      (exact &&
      (distance < minimum - epsilon ||
      distance > maximum + epsilon))
    )
      return refuseHumanMotion({
        performer: context.subject,
        kind: "reach",
        axis: "goal.effector.shin",
        value: distance,
        feasible: { kind: "range", minimum, maximum, unit: "m" },
        reason: `the shin point is ${distance} m from the hip, outside its nondegenerate reach`,
        fix: "move the hip or the target into the shin point's reach",
      }, context.offset + time);
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      line,
      1 / distance,
    );
    const span: number = Math.max(minimum, Math.min(maximum, distance));
    const along: number = (square + span ** 2) / (2 * span);
    const height: number = span === minimum || span === maximum
      ? 0
      : Math.sqrt(Math.max(0, thigh ** 2 - along ** 2));
    // A hanging knee projected directly onto a horizontal reach points
    // down, opposite the flexion plane of a raised thigh. Transport the
    // forward axis with the same shortest swing as a folded leg goal.
    let hint: IAutoMovieVector3;
    if (!("yaw" in pole)) hint = pole;
    else if (pole.progress === 0 || height === 0)
      hint = AutoMovieCoreVector3.subtract(pole.origin, hip);
    else {
      const front: IAutoMovieVector3 = readHumanReachForward(pole.yaw);
      const toward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        swing(axis),
        front,
      );
      hint = pole.progress === 1
        ? toward
        : readHumanLimbPoint(
            AutoMovieCoreVector3.subtract(pole.origin, hip),
            AutoMovieCoreVector3.scale(toward, thigh),
            pole.progress,
          );
    }
    const lateral: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      hint,
      axis,
      -AutoMovieCoreVector3.dot(axis, hint),
    );
    const width: number = AutoMovieCoreVector3.length(lateral);
    if (width <= epsilon && height > epsilon)
      return refuseHumanMotion({
        performer: context.subject,
        kind: "reach",
        axis: "knee",
        value: mark,
        reason: "the knee pole lies on the hip-to-shin line",
        fix: "move the knee pole off the line of reach",
      }, context.offset + time);
    const bend: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      AutoMovieCoreVector3.addScaled(hip, axis, along),
      lateral,
      width <= epsilon ? 0 : height / width,
    );
    const contact: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      hip,
      axis,
      span,
    );
    const point: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      bend,
      AutoMovieCoreVector3.subtract(contact, bend),
      1 / share,
    );
    return { success: true, value: { point, bend, bendPlaced: true } };
  };
}

/** Carry the resting knee plane onto the current line of reach. */
interface IHeading {
  yaw: number;
  origin: IAutoMovieVector3;
  progress: number;
}

import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareAlignHumanHandSurface,
} from "../hand-kinematics/prepareAlignHumanHandSurface";
import { prepareHumanTouchEffectorLocal } from "./prepareHumanTouchEffectorLocal";

/**
 * The arm goal that lays an effector on a contact point against a normal, its
 * along axis on a tangent.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter effector: The effector.
 * Parameter endOn: Align the ray from the wrist to the actual contact point with
 * the approach. A contact at the wrist keeps its surface normal.
 * Returns: The reader of the arm's goal, with the effector as the contact the
 * resolver keeps, from the contact point, the region's outward normal, the
 * tangent the effector's along axis follows and the elbow hint, world.
 */
export function prepareHumanTouchEffectorGoal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  endOn: boolean = false,
  rest: IAutoMovieMotionHumanTouchEffector.ILocalResult =
    prepareHumanTouchEffectorLocal(body, side)(effector).value,
): (
  at: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  tangent: IAutoMovieVector3,
  bend: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal {
  const length: number = AutoMovieCoreVector3.length(rest.point);
  const surface: { normal: IAutoMovieVector3; forward: IAutoMovieVector3 } = {
    normal:
      endOn && length > 0
        ? AutoMovieCoreVector3.normalize(rest.point)
        : rest.normal,
    forward: rest.forward,
  };
  const contact: Pick<IAutoMovieHumanLimbGoal, "contact"> =
    length < 1e-9 ? {} : { contact: rest.point };
  const align: ReturnType<typeof prepareAlignHumanHandSurface> =
    prepareAlignHumanHandSurface(surface);
  return (
    at: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    tangent: IAutoMovieVector3,
    bend: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    const rotation: IAutoMovieQuaternion = align({
      normal: AutoMovieCoreVector3.scale(normal, -1),
      forward: tangent,
    });
    return {
      point: AutoMovieCoreVector3.subtract(
        at,
        AutoMovieCoreQuaternion.rotateVector(rotation, rest.point),
      ),
      rotation,
      bend,
      ...contact,
    };
  };
}

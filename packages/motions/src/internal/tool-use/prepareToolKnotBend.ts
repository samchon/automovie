import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IToolGripPose } from "./IToolGripPose";
import type { IToolBendGoal } from "./prepare-tool-knot-bend/IToolBendGoal";

/**
 * The bend at a cycle knot on the entry trunk.
 *
 * At the contact knot a saw has zero excursion and the winning slope's
 * attitude, so its retained bend is consumed when the recomposed wrist goal
 * matches that slope's bit for bit, signed zero included. Every other knot,
 * and any mismatch, solves again.
 * @param goalAt The wrist goal of a grip pose on the entry trunk.
 * @param bendOf The bend solve on the entry trunk.
 * @param contact The winning slope's goal and admitted bend, if retained.
 * @returns The knot bend, of a knot's grip pose and whether it is the first.
 */
export function prepareToolKnotBend<Goal extends IToolBendGoal>(
  goalAt: (pose: IToolGripPose) => Goal,
  bendOf: (goal: Goal) => IAutoMovieVector3,
  contact: (IToolBendGoal & { bend: IAutoMovieVector3 }) | undefined,
): (pose: IToolGripPose, first: boolean) => IAutoMovieVector3 {
  return (pose: IToolGripPose, first: boolean): IAutoMovieVector3 => {
    const goal: Goal = goalAt(pose);
    const { point, rotation } = goal;
    if (
      first &&
      contact !== undefined &&
      Object.is(point.x, contact.point.x) &&
      Object.is(point.y, contact.point.y) &&
      Object.is(point.z, contact.point.z) &&
      Object.is(rotation.x, contact.rotation.x) &&
      Object.is(rotation.y, contact.rotation.y) &&
      Object.is(rotation.z, contact.rotation.z) &&
      Object.is(rotation.w, contact.rotation.w)
    )
      return contact.bend;
    return bendOf(goal);
  };
}

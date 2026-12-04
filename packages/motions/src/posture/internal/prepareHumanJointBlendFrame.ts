import {
  AutoMovieEngineDefaultJointAxes,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { readHumanBone } from "../../internal/body-kinematics/readHumanBone";
import type { IHumanJointBlendFrame } from "./IHumanJointBlendFrame";

/*
 * The frame a joint is blended in as a rotation, or null for a joint whose
 * constraint fixes a freedom, which is blended angle by angle.
 * Parameter body: The body, for the joint's axes and range.
 * Parameter bone: The joint.
 * Returns: The frame, or null.
 */
export function prepareHumanJointBlendFrame(
  body: Pick<IAutoMovieMotionHumanBody, "bones" | "skeleton">,
  bone: AutoMovieHumanoidBone,
): IHumanJointBlendFrame | null {
  const constraint: IAutoMovieJointConstraint | null =
    AutoMovieEngineKinematics.getConstraint(
      bone,
      readHumanBone(body, bone)?.constraint ?? null,
    );
  if (
    constraint !== null &&
    (constraint.flexion === null ||
      constraint.abduction === null ||
      constraint.twist === null)
  )
    return null;

  // The last record that declares axes states them; earlier ones stand where
  // it declares none.
  const axes: IAutoMovieJointAxes | undefined =
    [...body.skeleton.bones].reverse().find(
      (row: IAutoMovieBone): boolean =>
        row.bone === bone && row.axes !== undefined,
    )?.axes ?? AutoMovieEngineHumanoidJointAxes[bone];
  const swing: IAutoMovieJointConstraint["swingTwist"] = constraint?.swingTwist;
  const frame: IAutoMovieJointRotationFrame | undefined =
    swing === undefined || swing === null
      ? undefined
      : AutoMovieEngineSwingTwistRange.fromAxes(bone, axes);
  return {
    basis: AutoMovieEngineKinematics.normalizeJointAxes(
      axes ?? AutoMovieEngineDefaultJointAxes,
      "jointToQuaternion axes",
    ),
    rest: AutoMovieEngineHumanoidRestFrame[bone],
    domain: {
      bone,
      constraint:
        constraint === null || swing === null
          ? constraint
          : { ...constraint, swingTwist: null },
    },
    constraint,
    range:
      frame === undefined || constraint === null
        ? undefined
        : AutoMovieEngineSwingTwistRange.prepare(bone, frame, constraint),
  };
}

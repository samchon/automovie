import {
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
} from "@automovie/interface";

import { HUMAN_ARM_CHART_SCALE } from "./HUMAN_ARM_CHART_SCALE";
import { clampHumanArmJoint } from "./clampHumanArmJoint";
import { readHumanArmJointRotation } from "./readHumanArmJointRotation";

/*
 * An arm's coordinates.
 * Parameter setup: The arm.
 * Parameter arm: Its clinical triples.
 * Returns: The coordinates.
 */
export function encodeHumanArm(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  arm: IAutoMovieMotionHumanArmClearance.IArm,
): number[] {
  const place: { x: number; y: number; twist: number } =
    AutoMovieEngineSwingTwistRange.chart(
      readHumanArmJointRotation(setup, setup.bones.upper, arm.upper),
      setup.constraint.upper,
      setup.joint,
    );
  // An arm already past a range enters as it is shown, clamped.
  return [
    place.x * HUMAN_ARM_CHART_SCALE,
    place.y * HUMAN_ARM_CHART_SCALE,
    place.twist,
    ...clampHumanArmJoint(setup, setup.bones.lower, arm.lower),
    ...clampHumanArmJoint(setup, setup.bones.hand, arm.hand),
  ];
}

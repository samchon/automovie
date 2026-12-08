import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";

/**
 * The climbing pose: the hands up the rope in front with the elbows bent, the
 * feet drawn up into the lock, degrees. Provisional angles.
 */
export const CLIMB: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 0,
  roll: 0,
  joints: {
    ...HumanHandShape("left", "fist"),
    ...HumanHandShape("right", "fist"),
    leftUpperLeg: [60, 5, 0],
    rightUpperLeg: [60, 5, 0],
    leftLowerLeg: [90, 0, 0],
    rightLowerLeg: [90, 0, 0],
    leftUpperArm: [150, 15, 0],
    rightUpperArm: [150, 15, 0],
    leftLowerArm: [50, 0, 0],
    rightLowerArm: [50, 0, 0],
  },
};

import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";

/**
 * The heel hook: hanging from the branch, the left leg drawn up to hook its
 * heel over it, the right foot on the bole (provisional angles, degrees).
 */
export const HOOK: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: -10,
  roll: 0,
  joints: {
    ...HumanHandShape("left", "fist"),
    ...HumanHandShape("right", "fist"),
    leftUpperLeg: [120, 10, 0],
    rightUpperLeg: [60, 5, 0],
    leftLowerLeg: [110, 0, 0],
    rightLowerLeg: [80, 0, 0],
    leftUpperArm: [160, 15, 0],
    rightUpperArm: [160, 15, 0],
    leftLowerArm: [40, 0, 0],
    rightLowerArm: [40, 0, 0],
  },
};

import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";

/**
 * The astride sitting pose: the thighs spread over the branch, the shins
 * hanging, the hands forward on it (provisional).
 */
export const ASTRIDE: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 10,
  roll: 0,
  joints: {
    ...HumanHandShape("left", "fist"),
    ...HumanHandShape("right", "fist"),
    leftUpperLeg: [70, 30, 0],
    rightUpperLeg: [70, 30, 0],
    leftLowerLeg: [80, 0, 0],
    rightLowerLeg: [80, 0, 0],
    leftUpperArm: [60, 10, 0],
    rightUpperArm: [60, 10, 0],
    leftLowerArm: [20, 0, 0],
    rightLowerArm: [20, 0, 0],
  },
};

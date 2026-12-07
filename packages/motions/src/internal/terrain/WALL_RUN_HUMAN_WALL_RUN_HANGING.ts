import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

/**
 * Hanging from the top: the arms up and out over the head, the elbows a
 * little bent and clear of it, and the legs hanging (provisional angles,
 * degrees); the grips close the hands on the edge.
 */
export const WALL_RUN_HUMAN_WALL_RUN_HANGING: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 0,
  roll: 0,
  joints: {
    leftUpperArm: [160, 30, 0],
    rightUpperArm: [160, 30, 0],
    leftLowerArm: [20, 0, 0],
    rightLowerArm: [20, 0, 0],
    leftUpperLeg: [15, 5, 0],
    rightUpperLeg: [15, 5, 0],
    leftLowerLeg: [20, 0, 0],
    rightLowerLeg: [20, 0, 0],
  },
};
